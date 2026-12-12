// The text line: a senior texts instead of phoning. A text opens a request for the
// coordinator to call back; nothing is offered to volunteers until a person has spoken to them.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { queryOne, transaction } from './db'
import { UNKNOWN_TEXTER } from './types'

export const FIRST_REPLY =
  'Thanks for texting Come Say Hi. A coordinator will call you at this number, usually within a day, to arrange your visit. In an emergency call 911.'

export const LATER_REPLY =
  'Thanks, we added that to your request. A coordinator will call you at this number. In an emergency call 911.'

const MAX_BODY = 1600

export type InboundText = { messageId: string; from: string; body: string }

export type TextOutcome = {
  requestId: string
  /** True when this text opened a new request, false when it was added to one still awaiting a callback. */
  opened: boolean
  /** True when this exact message had already been stored (the provider retried). */
  duplicate: boolean
}

/**
 * Store a text from the line. Texts from a number that already has a request
 * awaiting its callback are added to that request instead of opening another.
 */
export async function receiveText(text: InboundText): Promise<TextOutcome> {
  const from = text.from.trim()
  const body = text.body.trim().slice(0, MAX_BODY)
  const messageId = text.messageId.trim()
  if (!from || !messageId) throw new Error('A text needs a sender and a message id')

  return transaction(async (client) => {
    // One sender at a time, so two texts sent together can't open two requests.
    await client.query('select pg_advisory_xact_lock(hashtext($1))', [from])

    const seen = await queryOne<{ request_id: string }>(
      'select request_id from inbound_texts where provider_message_id = $1',
      [messageId],
      client,
    )
    if (seen) return { requestId: seen.request_id, opened: false, duplicate: true }

    const waiting = await queryOne<{ id: string }>(
      `select id from visit_requests
       where senior_phone = $1 and source = 'text' and status = 'new'
       order by created_at desc limit 1`,
      [from],
      client,
    )
    let requestId = waiting?.id
    if (!requestId) {
      const created = await queryOne<{ id: string }>(
        `insert into visit_requests (senior_name, senior_phone, kind, neighborhood, source)
         values ($1, $2, 'company', '', 'text') returning id`,
        [UNKNOWN_TEXTER, from],
        client,
      )
      requestId = created!.id
    }
    await client.query(
      'insert into inbound_texts (provider_message_id, from_phone, body, request_id) values ($1, $2, $3, $4)',
      [messageId, from, body, requestId],
    )
    await client.query(
      `insert into request_events (request_id, kind) values ($1, $2)`,
      [requestId, waiting ? 'texted_again' : 'texted'],
    )
    return { requestId, opened: !waiting, duplicate: false }
  })
}

/**
 * Checks Twilio's signature on a webhook: base64 HMAC-SHA1, keyed with the account's
 * auth token, of the webhook URL followed by each form field name and value in name order.
 */
export function isValidTwilioSignature(
  authToken: string,
  url: string,
  params: Record<string, string>,
  signature: string | null,
): boolean {
  if (!authToken || !signature) return false
  const data = Object.keys(params)
    .sort()
    .reduce((all, key) => all + key + params[key], url)
  const expected = createHmac('sha1', authToken).update(data, 'utf8').digest()
  const given = Buffer.from(signature, 'base64')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
