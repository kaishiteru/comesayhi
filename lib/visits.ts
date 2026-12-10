// The volunteer's side. The privacy rule lives here: a volunteer sees a
// senior's surname, phone number and address only while they hold the visit.
import type { PoolClient } from 'pg'
import { isUuid, query, queryOne, transaction } from './db'
import { DomainError } from './errors'
import { requireVolunteer } from './people'
import type { RequestKind, RequestStatus } from './types'

async function addEvent(
  client: PoolClient,
  requestId: string,
  actorId: string,
  kind: string,
  note = '',
): Promise<void> {
  await client.query(
    'insert into request_events (request_id, actor_id, kind, note) values ($1, $2, $3, $4)',
    [requestId, actorId, kind, note],
  )
}

export type OfferCard = {
  id: string
  firstName: string
  kind: RequestKind
  summary: string
  neighborhood: string
  preferredTime: string
  offeredAt: Date
}

/** Open offers for this volunteer: first name and neighborhood only. */
export async function listOffers(volunteerId: string): Promise<OfferCard[]> {
  await requireVolunteer(volunteerId)
  const rows = await query<{
    id: string
    first_name: string
    kind: RequestKind
    summary: string
    neighborhood: string
    preferred_time: string
    created_at: Date
  }>(
    `select o.id, split_part(r.senior_name, ' ', 1) as first_name, r.kind, r.summary,
            r.neighborhood, r.preferred_time, o.created_at
     from offers o
     join visit_requests r on r.id = o.request_id
     where o.volunteer_id = $1 and o.status = 'pending' and r.status = 'offered'
     order by o.created_at`,
    [volunteerId],
  )
  return rows.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    kind: row.kind,
    summary: row.summary,
    neighborhood: row.neighborhood,
    preferredTime: row.preferred_time,
    offeredAt: row.created_at,
  }))
}

/**
 * Accept or decline an offer. The first volunteer to accept gets the visit;
 * anyone who answers after that is told it has been taken. Returns the new
 * visit's id when accepted.
 */
export async function respondToOffer(
  volunteerId: string,
  offerId: string,
  answer: 'accept' | 'decline',
): Promise<string | null> {
  const volunteer = await requireVolunteer(volunteerId)
  if (!isUuid(offerId)) throw new DomainError('not_found')

  return transaction(async (client) => {
    const found = await queryOne<{ request_id: string }>(
      'select request_id from offers where id = $1 and volunteer_id = $2',
      [offerId, volunteerId],
      client,
    )
    if (!found) throw new DomainError('not_found')

    // Lock the request first so two volunteers answering at once queue up.
    const request = await queryOne<{ status: RequestStatus }>(
      'select status from visit_requests where id = $1 for update',
      [found.request_id],
      client,
    )
    const offer = await queryOne<{ status: string }>(
      'select status from offers where id = $1 for update',
      [offerId],
      client,
    )
    if (!request || !offer) throw new DomainError('not_found')
    if (offer.status !== 'pending' || request.status !== 'offered') {
      throw new DomainError(request.status === 'matched' ? 'already_taken' : 'offer_closed')
    }

    if (answer === 'decline') {
      await client.query(
        `update offers set status = 'declined', responded_at = now() where id = $1`,
        [offerId],
      )
      const remaining = await queryOne<{ count: number }>(
        `select count(*)::int as count from offers where request_id = $1 and status = 'pending'`,
        [found.request_id],
        client,
      )
      if (remaining!.count === 0) {
        // Nobody left to answer: hand it back to the coordinator to offer again.
        await client.query(
          `update visit_requests set status = 'confirmed', updated_at = now() where id = $1`,
          [found.request_id],
        )
      }
      await addEvent(client, found.request_id, volunteerId, 'declined')
      return null
    }

    if (!volunteer.vetted) throw new DomainError('not_allowed')
    await client.query(
      `update offers set status = 'accepted', responded_at = now() where id = $1`,
      [offerId],
    )
    await client.query(
      `update offers set status = 'withdrawn', responded_at = now()
       where request_id = $1 and status = 'pending'`,
      [found.request_id],
    )
    await client.query(
      `update visit_requests set status = 'matched', updated_at = now() where id = $1`,
      [found.request_id],
    )
    const visit = await queryOne<{ id: string }>(
      'insert into visits (request_id, volunteer_id) values ($1, $2) returning id',
      [found.request_id, volunteerId],
      client,
    )
    await addEvent(client, found.request_id, volunteerId, 'accepted')
    return visit!.id
  })
}

export type UpcomingVisit = {
  id: string
  firstName: string
  kind: RequestKind
  neighborhood: string
  preferredTime: string
  underWay: boolean
}

export async function listUpcomingVisits(volunteerId: string): Promise<UpcomingVisit[]> {
  await requireVolunteer(volunteerId)
  const rows = await query<{
    id: string
    first_name: string
    kind: RequestKind
    neighborhood: string
    preferred_time: string
    status: RequestStatus
  }>(
    `select v.id, split_part(r.senior_name, ' ', 1) as first_name, r.kind, r.neighborhood,
            r.preferred_time, r.status
     from visits v
     join visit_requests r on r.id = v.request_id
     where v.volunteer_id = $1 and r.status in ('matched', 'in_progress')
     order by v.created_at`,
    [volunteerId],
  )
  return rows.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    kind: row.kind,
    neighborhood: row.neighborhood,
    preferredTime: row.preferred_time,
    underWay: row.status === 'in_progress',
  }))
}

export type VisitForVolunteer = {
  id: string
  stage: 'upcoming' | 'under_way' | 'finished'
  firstName: string
  kind: RequestKind
  summary: string
  neighborhood: string
  preferredTime: string
  checkedInAt: Date | null
  checkedOutAt: Date | null
  /** Present only until the visit is finished. */
  contact: { fullName: string; phone: string; address: string } | null
}

/** One of this volunteer's own visits. Contact details stop being returned once it is finished. */
export async function getVisit(
  volunteerId: string,
  visitId: string,
): Promise<VisitForVolunteer | null> {
  await requireVolunteer(volunteerId)
  if (!isUuid(visitId)) return null
  const row = await queryOne<{
    id: string
    status: RequestStatus
    first_name: string
    kind: RequestKind
    summary: string
    neighborhood: string
    preferred_time: string
    checked_in_at: Date | null
    checked_out_at: Date | null
    full_name: string | null
    phone: string | null
    address: string | null
  }>(
    `select v.id, r.status, split_part(r.senior_name, ' ', 1) as first_name, r.kind, r.summary,
            r.neighborhood, r.preferred_time, v.checked_in_at, v.checked_out_at,
            case when r.status in ('matched', 'in_progress') then r.senior_name end as full_name,
            case when r.status in ('matched', 'in_progress') then r.senior_phone end as phone,
            case when r.status in ('matched', 'in_progress') then r.address end as address
     from visits v
     join visit_requests r on r.id = v.request_id
     where v.id = $1 and v.volunteer_id = $2
       and r.status in ('matched', 'in_progress', 'completed')`,
    [visitId, volunteerId],
  )
  if (!row) return null
  return {
    id: row.id,
    stage: row.status === 'matched' ? 'upcoming' : row.status === 'in_progress' ? 'under_way' : 'finished',
    firstName: row.first_name,
    kind: row.kind,
    summary: row.summary,
    neighborhood: row.neighborhood,
    preferredTime: row.preferred_time,
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    contact:
      row.full_name === null
        ? null
        : { fullName: row.full_name, phone: row.phone ?? '', address: row.address ?? '' },
  }
}

async function lockOwnVisit(client: PoolClient, volunteerId: string, visitId: string) {
  if (!isUuid(visitId)) throw new DomainError('not_found')
  const visit = await queryOne<{ request_id: string }>(
    'select request_id from visits where id = $1 and volunteer_id = $2',
    [visitId, volunteerId],
    client,
  )
  if (!visit) throw new DomainError('not_found')
  const request = await queryOne<{ status: RequestStatus }>(
    'select status from visit_requests where id = $1 for update',
    [visit.request_id],
    client,
  )
  // The visit may have been released or cancelled while we waited for the lock.
  const stillThere = await queryOne<{ id: string }>(
    'select id from visits where id = $1 and volunteer_id = $2 for update',
    [visitId, volunteerId],
    client,
  )
  if (!request || !stillThere) throw new DomainError('not_found')
  return { requestId: visit.request_id, status: request.status }
}

/** The volunteer has arrived. */
export async function checkIn(volunteerId: string, visitId: string): Promise<void> {
  await requireVolunteer(volunteerId)
  await transaction(async (client) => {
    const { requestId, status } = await lockOwnVisit(client, volunteerId, visitId)
    if (status !== 'matched') throw new DomainError('wrong_stage')
    await client.query('update visits set checked_in_at = now() where id = $1', [visitId])
    await client.query(
      `update visit_requests set status = 'in_progress', updated_at = now() where id = $1`,
      [requestId],
    )
    await addEvent(client, requestId, volunteerId, 'checked_in')
  })
}

/** The visit is over. This is the moment goodwill is earned, once per visit. */
export async function checkOut(volunteerId: string, visitId: string): Promise<void> {
  await requireVolunteer(volunteerId)
  await transaction(async (client) => {
    const { requestId, status } = await lockOwnVisit(client, volunteerId, visitId)
    if (status !== 'in_progress') throw new DomainError('wrong_stage')
    await client.query('update visits set checked_out_at = now() where id = $1', [visitId])
    await client.query(
      `update visit_requests set status = 'completed', updated_at = now() where id = $1`,
      [requestId],
    )
    await client.query(
      `insert into goodwill_entries (volunteer_id, visit_id) values ($1, $2)
       on conflict (visit_id) do nothing`,
      [volunteerId, visitId],
    )
    await addEvent(client, requestId, volunteerId, 'checked_out')
  })
}

/** The volunteer can't make it after all. The request goes back to the coordinator. */
export async function releaseVisit(volunteerId: string, visitId: string): Promise<void> {
  await requireVolunteer(volunteerId)
  await transaction(async (client) => {
    const { requestId, status } = await lockOwnVisit(client, volunteerId, visitId)
    if (status !== 'matched') throw new DomainError('wrong_stage')
    await client.query('delete from visits where id = $1', [visitId])
    await client.query(
      `update offers set status = 'declined', responded_at = now()
       where request_id = $1 and volunteer_id = $2`,
      [requestId, volunteerId],
    )
    await client.query(
      `update visit_requests set status = 'confirmed', updated_at = now() where id = $1`,
      [requestId],
    )
    await addEvent(client, requestId, volunteerId, 'released')
  })
}

/** Tell the coordinator something is worrying about a visit, before, during or after it. */
export async function raiseConcern(
  volunteerId: string,
  visitId: string,
  message: string,
): Promise<void> {
  await requireVolunteer(volunteerId)
  const text = message.trim()
  if (!text) throw new DomainError('missing_fields')
  if (!isUuid(visitId)) throw new DomainError('not_found')
  await transaction(async (client) => {
    const visit = await queryOne<{ request_id: string }>(
      'select request_id from visits where id = $1 and volunteer_id = $2',
      [visitId, volunteerId],
      client,
    )
    if (!visit) throw new DomainError('not_found')
    await client.query(
      'insert into concerns (request_id, raised_by, message) values ($1, $2, $3)',
      [visit.request_id, volunteerId, text],
    )
    await addEvent(client, visit.request_id, volunteerId, 'concern')
  })
}

export type HistoryItem = {
  visitId: string
  firstName: string
  kind: RequestKind
  neighborhood: string
  finishedAt: Date
  points: number
  comeAgain: boolean | null
}

/** Finished visits, newest first. No surnames, phone numbers or addresses. */
export async function listHistory(volunteerId: string): Promise<HistoryItem[]> {
  await requireVolunteer(volunteerId)
  const rows = await query<{
    visit_id: string
    first_name: string
    kind: RequestKind
    neighborhood: string
    checked_out_at: Date
    points: number
    come_again: boolean | null
  }>(
    `select v.id as visit_id, split_part(r.senior_name, ' ', 1) as first_name, r.kind,
            r.neighborhood, v.checked_out_at, coalesce(g.points, 0)::int as points, v.come_again
     from visits v
     join visit_requests r on r.id = v.request_id
     left join goodwill_entries g on g.visit_id = v.id
     where v.volunteer_id = $1 and v.checked_out_at is not null
     order by v.checked_out_at desc`,
    [volunteerId],
  )
  return rows.map((row) => ({
    visitId: row.visit_id,
    firstName: row.first_name,
    kind: row.kind,
    neighborhood: row.neighborhood,
    finishedAt: row.checked_out_at,
    points: row.points,
    comeAgain: row.come_again,
  }))
}

export async function goodwillTotal(volunteerId: string): Promise<number> {
  const row = await queryOne<{ total: number }>(
    'select coalesce(sum(points), 0)::int as total from goodwill_entries where volunteer_id = $1',
    [volunteerId],
  )
  return row!.total
}
