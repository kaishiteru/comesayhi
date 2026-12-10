import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { closePool, queryOne } from '@/lib/db'
import { DomainError } from '@/lib/errors'
import {
  cancelRequest,
  createRequest,
  getRequest,
  listRequests,
  offerRequest,
  recordFollowUp,
  suggestVolunteers,
  updateRequest,
} from '@/lib/requests'
import {
  checkIn,
  checkOut,
  getVisit,
  goodwillTotal,
  listHistory,
  listOffers,
  listUpcomingVisits,
  raiseConcern,
  releaseVisit,
  respondToOffer,
} from '@/lib/visits'
import { createWorld, dorothy, dorothyAddress, emptyDatabase, type World } from './helpers'

let world: World

beforeEach(async () => {
  await emptyDatabase()
  world = await createWorld()
})

afterAll(async () => {
  await closePool()
})

async function expectCode(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toSatisfy(
    (error) => error instanceof DomainError && error.code === code,
  )
}

/** A request that has been called back and offered to Ana and Ben. */
async function offeredRequest(): Promise<string> {
  const id = await createRequest(world.coordinator, dorothy)
  await updateRequest(world.coordinator, id, { ...dorothy, address: dorothyAddress }, { confirm: true })
  await offerRequest(world.coordinator, id, [world.ana, world.ben])
  return id
}

async function statusOf(requestId: string) {
  const row = await queryOne<{ status: string }>('select status from visit_requests where id = $1', [
    requestId,
  ])
  return row!.status
}

describe('logging and confirming a request', () => {
  it('starts as new and needs the basics filled in', async () => {
    const id = await createRequest(world.coordinator, dorothy)
    expect(await statusOf(id)).toBe('new')
    await expectCode(createRequest(world.coordinator, { ...dorothy, seniorName: '  ' }), 'missing_fields')
  })

  it('only coordinators can log, see or change requests', async () => {
    await expectCode(createRequest(world.ana, dorothy), 'not_allowed')
    const id = await createRequest(world.coordinator, dorothy)
    await expectCode(getRequest(world.ana, id), 'not_allowed')
    await expectCode(listRequests(world.ana), 'not_allowed')
    await expectCode(cancelRequest(world.ana, id, ''), 'not_allowed')
  })

  it('cannot be confirmed for a home visit without an address', async () => {
    const id = await createRequest(world.coordinator, dorothy)
    await expectCode(updateRequest(world.coordinator, id, dorothy, { confirm: true }), 'address_required')
    expect(await statusOf(id)).toBe('new')
  })

  it('a phone call can be confirmed without an address', async () => {
    const call = { ...dorothy, kind: 'phone_call' as const }
    const id = await createRequest(world.coordinator, call)
    await updateRequest(world.coordinator, id, call, { confirm: true })
    expect(await statusOf(id)).toBe('confirmed')
  })

  it('cannot be offered before the callback', async () => {
    const id = await createRequest(world.coordinator, dorothy)
    await expectCode(offerRequest(world.coordinator, id, [world.ana]), 'not_ready_to_offer')
  })
})

describe('offering to volunteers', () => {
  it('suggests only screened, active volunteers', async () => {
    const id = await createRequest(world.coordinator, dorothy)
    const names = (await suggestVolunteers(world.coordinator, id)).map((v) => v.fullName)
    expect(names.sort()).toEqual(['Ana Volunteer', 'Ben Volunteer'])
  })

  it('refuses volunteers who are unscreened or inactive', async () => {
    const id = await createRequest(world.coordinator, dorothy)
    await updateRequest(world.coordinator, id, { ...dorothy, address: dorothyAddress }, { confirm: true })
    await expectCode(offerRequest(world.coordinator, id, [world.ana, world.unvetted]), 'volunteer_not_eligible')
    await expectCode(offerRequest(world.coordinator, id, [world.inactive]), 'volunteer_not_eligible')
    await expectCode(offerRequest(world.coordinator, id, []), 'no_volunteers_chosen')
    expect(await statusOf(id)).toBe('confirmed')
  })

  it('shows a volunteer the first name and neighborhood, never contact details', async () => {
    await offeredRequest()
    const offers = await listOffers(world.ana)
    expect(offers).toHaveLength(1)
    expect(offers[0].firstName).toBe('Dorothy')
    expect(offers[0].neighborhood).toBe('Maple Heights')
    const everything = JSON.stringify(offers)
    expect(everything).not.toContain('Whitfield')
    expect(everything).not.toContain('555-0141')
    expect(everything).not.toContain('Linden')
    expect(everything).not.toContain('Hard of hearing')
  })
})

describe('accepting and declining', () => {
  it('gives the visit to whoever accepts first and closes the other offers', async () => {
    const id = await offeredRequest()
    const [anaOffer] = await listOffers(world.ana)
    const [benOffer] = await listOffers(world.ben)

    const visitId = await respondToOffer(world.ana, anaOffer.id, 'accept')
    expect(visitId).toBeTruthy()
    expect(await statusOf(id)).toBe('matched')
    expect(await listOffers(world.ben)).toHaveLength(0)
    await expectCode(respondToOffer(world.ben, benOffer.id, 'accept'), 'already_taken')
  })

  it('lets only one of two simultaneous accepts win', async () => {
    await offeredRequest()
    const [anaOffer] = await listOffers(world.ana)
    const [benOffer] = await listOffers(world.ben)
    const results = await Promise.allSettled([
      respondToOffer(world.ana, anaOffer.id, 'accept'),
      respondToOffer(world.ben, benOffer.id, 'accept'),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const visits = await queryOne<{ count: number }>('select count(*)::int as count from visits')
    expect(visits!.count).toBe(1)
  })

  it("does not let a volunteer answer someone else's offer", async () => {
    await offeredRequest()
    const [anaOffer] = await listOffers(world.ana)
    await expectCode(respondToOffer(world.ben, anaOffer.id, 'accept'), 'not_found')
  })

  it('returns the request to the coordinator when everyone declines', async () => {
    const id = await offeredRequest()
    const [anaOffer] = await listOffers(world.ana)
    const [benOffer] = await listOffers(world.ben)
    await respondToOffer(world.ana, anaOffer.id, 'decline')
    expect(await statusOf(id)).toBe('offered')
    await respondToOffer(world.ben, benOffer.id, 'decline')
    expect(await statusOf(id)).toBe('confirmed')
  })
})

describe('the visit itself', () => {
  async function acceptedVisit() {
    const requestId = await offeredRequest()
    const [anaOffer] = await listOffers(world.ana)
    const visitId = (await respondToOffer(world.ana, anaOffer.id, 'accept'))!
    return { requestId, visitId }
  }

  it('shows contact details to the matched volunteer only', async () => {
    const { visitId } = await acceptedVisit()
    const visit = await getVisit(world.ana, visitId)
    expect(visit!.contact).toEqual({
      fullName: 'Dorothy Whitfield',
      phone: '555-0141',
      address: dorothyAddress,
    })
    expect(await getVisit(world.ben, visitId)).toBeNull()
    await expectCode(getVisit(world.coordinator, visitId), 'not_allowed')
  })

  it('awards goodwill once, at check-out, and not for accepting', async () => {
    const { requestId, visitId } = await acceptedVisit()
    expect(await goodwillTotal(world.ana)).toBe(0)

    await expectCode(checkOut(world.ana, visitId), 'wrong_stage')
    await checkIn(world.ana, visitId)
    expect(await statusOf(requestId)).toBe('in_progress')
    expect(await goodwillTotal(world.ana)).toBe(0)

    await checkOut(world.ana, visitId)
    expect(await statusOf(requestId)).toBe('completed')
    expect(await goodwillTotal(world.ana)).toBe(1)

    await expectCode(checkOut(world.ana, visitId), 'wrong_stage')
    expect(await goodwillTotal(world.ana)).toBe(1)
    expect(await goodwillTotal(world.ben)).toBe(0)
  })

  it("does not let another volunteer check in to someone's visit", async () => {
    const { visitId } = await acceptedVisit()
    await expectCode(checkIn(world.ben, visitId), 'not_found')
  })

  it('hides contact details again once the visit is finished', async () => {
    const { visitId } = await acceptedVisit()
    await checkIn(world.ana, visitId)
    await checkOut(world.ana, visitId)

    const visit = await getVisit(world.ana, visitId)
    expect(visit!.stage).toBe('finished')
    expect(visit!.contact).toBeNull()

    const history = await listHistory(world.ana)
    expect(history).toHaveLength(1)
    expect(history[0].firstName).toBe('Dorothy')
    expect(JSON.stringify(history)).not.toContain('Whitfield')
    expect(JSON.stringify(history)).not.toContain('Linden')
  })

  it('hands the request back when the volunteer cannot make it', async () => {
    const { requestId, visitId } = await acceptedVisit()
    await releaseVisit(world.ana, visitId)
    expect(await statusOf(requestId)).toBe('confirmed')
    expect(await listUpcomingVisits(world.ana)).toHaveLength(0)
    expect(await getVisit(world.ana, visitId)).toBeNull()
    // Ben's offer was withdrawn when Ana accepted, and Ana has now declined.
    expect(await suggestVolunteers(world.coordinator, requestId)).toHaveLength(0)
  })

  it('removes the visit from the volunteer when the coordinator cancels', async () => {
    const { requestId, visitId } = await acceptedVisit()
    await cancelRequest(world.coordinator, requestId, 'Family visiting instead')
    expect(await statusOf(requestId)).toBe('cancelled')
    expect(await getVisit(world.ana, visitId)).toBeNull()
    await expectCode(cancelRequest(world.coordinator, requestId, ''), 'already_closed')
  })

  it('records the follow-up and shows the volunteer they were asked back', async () => {
    const { requestId, visitId } = await acceptedVisit()
    await expectCode(recordFollowUp(world.coordinator, requestId, true, ''), 'wrong_stage')
    await checkIn(world.ana, visitId)
    await checkOut(world.ana, visitId)
    await recordFollowUp(world.coordinator, requestId, true, 'Lovely visit.')

    const detail = await getRequest(world.coordinator, requestId)
    expect(detail!.visit!.comeAgain).toBe(true)
    expect((await listHistory(world.ana))[0].comeAgain).toBe(true)
  })

  it('passes a concern to the coordinator', async () => {
    const { requestId, visitId } = await acceptedVisit()
    await expectCode(raiseConcern(world.ben, visitId, 'Not my visit'), 'not_found')
    await raiseConcern(world.ana, visitId, 'The stairs to her flat have no handrail.')
    const detail = await getRequest(world.coordinator, requestId)
    expect(detail!.concerns).toHaveLength(1)
    expect(detail!.concerns[0].raisedByName).toBe('Ana Volunteer')
    const [listed] = await listRequests(world.coordinator)
    expect(listed.openConcerns).toBe(1)
  })
})
