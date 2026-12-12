import { createHmac } from 'node:crypto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { closePool, query } from '@/lib/db'
import { DomainError } from '@/lib/errors'
import { getRequest, listRequests, updateRequest } from '@/lib/requests'
import { isValidTwilioSignature, receiveText } from '@/lib/texts'
import { UNKNOWN_TEXTER } from '@/lib/types'
import { createWorld, dorothy, dorothyAddress, emptyDatabase, type World } from './helpers'

let world: World

beforeEach(async () => {
  await emptyDatabase()
  world = await createWorld()
})

afterAll(async () => {
  await closePool()
})

const first = { messageId: 'SM1', from: '+15555550160', body: ' Could someone visit me on Friday? ' }

describe('a text to the line', () => {
  it('opens a request for the coordinator to call back', async () => {
    const outcome = await receiveText(first)
    expect(outcome).toMatchObject({ opened: true, duplicate: false })

    const request = await getRequest(world.coordinator, outcome.requestId)
    expect(request).toMatchObject({
      seniorName: UNKNOWN_TEXTER,
      seniorPhone: '+15555550160',
      status: 'new',
      source: 'text',
    })
    expect(request?.texts.map((text) => text.body)).toEqual(['Could someone visit me on Friday?'])
    expect(request?.events.map((event) => event.kind)).toEqual(['texted'])
  })

  it('stores a retried delivery once', async () => {
    const outcome = await receiveText(first)
    const again = await receiveText(first)
    expect(again).toEqual({ requestId: outcome.requestId, opened: false, duplicate: true })
    expect(await query('select id from inbound_texts')).toHaveLength(1)
    expect(await listRequests(world.coordinator)).toHaveLength(1)
  })

  it('adds a second text to the request still awaiting its callback', async () => {
    const outcome = await receiveText(first)
    const second = await receiveText({ ...first, messageId: 'SM2', body: 'Mornings are best.' })
    expect(second).toEqual({ requestId: outcome.requestId, opened: false, duplicate: false })
    const request = await getRequest(world.coordinator, outcome.requestId)
    expect(request?.texts).toHaveLength(2)
    expect(await listRequests(world.coordinator)).toHaveLength(1)
  })

  it('opens only one request when two texts arrive together', async () => {
    await Promise.all([receiveText(first), receiveText({ ...first, messageId: 'SM2' })])
    expect(await listRequests(world.coordinator)).toHaveLength(1)
  })

  it('opens a new request once the earlier one has been confirmed', async () => {
    const outcome = await receiveText(first)
    await updateRequest(
      world.coordinator,
      outcome.requestId,
      { ...dorothy, seniorPhone: first.from, address: dorothyAddress, source: 'text' },
      { confirm: true },
    )
    const later = await receiveText({ ...first, messageId: 'SM3', body: 'Could I have another visit?' })
    expect(later.opened).toBe(true)
    expect(later.requestId).not.toBe(outcome.requestId)
  })

  it("can't be confirmed until the coordinator has taken a name", async () => {
    const outcome = await receiveText(first)
    await expect(
      updateRequest(
        world.coordinator,
        outcome.requestId,
        { ...dorothy, seniorName: UNKNOWN_TEXTER, address: dorothyAddress, source: 'text' },
        { confirm: true },
      ),
    ).rejects.toThrow(DomainError)
  })
})

describe('the text provider signature', () => {
  const token = 'test-token'
  const url = 'https://example.org/api/texts/inbound'
  const params = { MessageSid: 'SM1', From: '+15555550160', Body: 'Hello' }
  const sign = (fields: Record<string, string>) =>
    createHmac('sha1', token)
      .update(Object.keys(fields).sort().reduce((all, key) => all + key + fields[key], url))
      .digest('base64')

  it('accepts a correctly signed request', () => {
    expect(isValidTwilioSignature(token, url, params, sign(params))).toBe(true)
  })

  it('rejects a changed body, a wrong token and a missing signature', () => {
    expect(isValidTwilioSignature(token, url, { ...params, Body: 'Changed' }, sign(params))).toBe(false)
    expect(isValidTwilioSignature('other-token', url, params, sign(params))).toBe(false)
    expect(isValidTwilioSignature(token, url, params, null)).toBe(false)
  })
})
