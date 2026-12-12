// The coordinator's side: logging requests, calling back, offering them to
// volunteers and following up. Every function checks the caller is a coordinator.
import type { PoolClient } from 'pg'
import { isUuid, query, queryOne, transaction } from './db'
import { DomainError } from './errors'
import { requireCoordinator } from './people'
import {
  needsAddress,
  REQUEST_KINDS,
  REQUEST_SOURCES,
  UNKNOWN_TEXTER,
  type OfferStatus,
  type RequestKind,
  type RequestSource,
  type RequestStatus,
} from './types'

export type RequestInput = {
  seniorName: string
  seniorPhone: string
  kind: RequestKind
  summary: string
  privateNotes: string
  neighborhood: string
  address: string
  preferredTime: string
  source: RequestSource
}

function clean(input: RequestInput): RequestInput {
  const cleaned: RequestInput = {
    seniorName: input.seniorName.trim(),
    seniorPhone: input.seniorPhone.trim(),
    kind: input.kind,
    summary: input.summary.trim(),
    privateNotes: input.privateNotes.trim(),
    neighborhood: input.neighborhood.trim(),
    address: input.address.trim(),
    preferredTime: input.preferredTime.trim(),
    source: input.source,
  }
  if (
    !cleaned.seniorName ||
    cleaned.seniorName === UNKNOWN_TEXTER ||
    !cleaned.seniorPhone ||
    !cleaned.neighborhood ||
    !cleaned.summary ||
    !REQUEST_KINDS.includes(cleaned.kind) ||
    !REQUEST_SOURCES.includes(cleaned.source)
  ) {
    throw new DomainError('missing_fields')
  }
  return cleaned
}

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

async function lockRequest(client: PoolClient, requestId: string) {
  if (!isUuid(requestId)) throw new DomainError('not_found')
  const request = await queryOne<{ id: string; status: RequestStatus; kind: RequestKind }>(
    'select id, status, kind from visit_requests where id = $1 for update',
    [requestId],
    client,
  )
  if (!request) throw new DomainError('not_found')
  return request
}

/** Log a new request, usually from a message left on the phone line. */
export async function createRequest(actorId: string, input: RequestInput): Promise<string> {
  await requireCoordinator(actorId)
  const data = clean(input)
  return transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into visit_requests
         (senior_name, senior_phone, kind, summary, private_notes, neighborhood, address,
          preferred_time, source, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning id`,
      [
        data.seniorName,
        data.seniorPhone,
        data.kind,
        data.summary,
        data.privateNotes,
        data.neighborhood,
        data.address,
        data.preferredTime,
        data.source,
        actorId,
      ],
      client,
    )
    await addEvent(client, row!.id, actorId, 'created')
    return row!.id
  })
}

/**
 * Save edits to a request. With `confirm`, also record that the coordinator
 * has spoken to the senior, which is what makes the request offerable.
 */
export async function updateRequest(
  actorId: string,
  requestId: string,
  input: RequestInput,
  options: { confirm: boolean },
): Promise<void> {
  await requireCoordinator(actorId)
  const data = clean(input)
  await transaction(async (client) => {
    const request = await lockRequest(client, requestId)
    if (request.status === 'completed' || request.status === 'cancelled') {
      throw new DomainError('already_closed')
    }
    const confirming = options.confirm && request.status === 'new'
    const pastCallback = request.status !== 'new'
    if ((confirming || pastCallback) && needsAddress(data.kind) && !data.address) {
      throw new DomainError('address_required')
    }
    await client.query(
      `update visit_requests set
         senior_name = $2, senior_phone = $3, kind = $4, summary = $5, private_notes = $6,
         neighborhood = $7, address = $8, preferred_time = $9, source = $10, updated_at = now(),
         status = case when $11 then 'confirmed' else status end,
         confirmed_at = case when $11 then now() else confirmed_at end
       where id = $1`,
      [
        requestId,
        data.seniorName,
        data.seniorPhone,
        data.kind,
        data.summary,
        data.privateNotes,
        data.neighborhood,
        data.address,
        data.preferredTime,
        data.source,
        confirming,
      ],
    )
    await addEvent(client, requestId, actorId, confirming ? 'confirmed' : 'updated')
  })
}

export type VolunteerSuggestion = {
  id: string
  fullName: string
  organizationName: string | null
  neighborhood: string
  nearby: boolean
  recentVisits: number
}

/** Screened, active volunteers who have not been offered this request yet. */
export async function suggestVolunteers(
  actorId: string,
  requestId: string,
): Promise<VolunteerSuggestion[]> {
  await requireCoordinator(actorId)
  if (!isUuid(requestId)) return []
  const rows = await query<{
    id: string
    full_name: string
    organization_name: string | null
    neighborhood: string
    nearby: boolean
    recent_visits: number
  }>(
    `select p.id, p.full_name, o.name as organization_name, p.neighborhood,
            (p.neighborhood = r.neighborhood) as nearby,
            (select count(*)::int from visits v
              where v.volunteer_id = p.id and v.created_at > now() - interval '30 days') as recent_visits
     from people p
     join visit_requests r on r.id = $1
     left join organizations o on o.id = p.organization_id
     where p.role = 'volunteer' and p.active and p.vetting_confirmed_on is not null
       and not exists (
         select 1 from offers x where x.request_id = r.id and x.volunteer_id = p.id
       )
     order by nearby desc, recent_visits, p.full_name`,
    [requestId],
  )
  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    organizationName: row.organization_name,
    neighborhood: row.neighborhood,
    nearby: row.nearby,
    recentVisits: row.recent_visits,
  }))
}

/** Offer a confirmed request to the chosen volunteers. */
export async function offerRequest(
  actorId: string,
  requestId: string,
  volunteerIds: string[],
): Promise<void> {
  await requireCoordinator(actorId)
  const ids = [...new Set(volunteerIds)]
  if (ids.length === 0) throw new DomainError('no_volunteers_chosen')
  if (!ids.every(isUuid)) throw new DomainError('volunteer_not_eligible')

  await transaction(async (client) => {
    const request = await lockRequest(client, requestId)
    if (request.status !== 'confirmed' && request.status !== 'offered') {
      throw new DomainError(request.status === 'new' ? 'not_ready_to_offer' : 'wrong_stage')
    }
    const eligible = await query<{ id: string }>(
      `select id from people
       where id = any($1::uuid[]) and role = 'volunteer' and active
         and vetting_confirmed_on is not null`,
      [ids],
      client,
    )
    if (eligible.length !== ids.length) throw new DomainError('volunteer_not_eligible')

    const inserted = await query<{ id: string }>(
      `insert into offers (request_id, volunteer_id)
       select $1, unnest($2::uuid[])
       on conflict (request_id, volunteer_id) do nothing
       returning id`,
      [requestId, ids],
      client,
    )
    if (inserted.length === 0) throw new DomainError('no_volunteers_chosen')

    await client.query(
      `update visit_requests set status = 'offered', updated_at = now() where id = $1`,
      [requestId],
    )
    const count = inserted.length
    await addEvent(
      client,
      requestId,
      actorId,
      'offered',
      `Offered to ${count} volunteer${count === 1 ? '' : 's'}`,
    )
  })
}

/** Cancel a request that has not started. Any arranged visit is removed. */
export async function cancelRequest(
  actorId: string,
  requestId: string,
  reason: string,
): Promise<void> {
  await requireCoordinator(actorId)
  await transaction(async (client) => {
    const request = await lockRequest(client, requestId)
    if (request.status === 'completed' || request.status === 'cancelled') {
      throw new DomainError('already_closed')
    }
    if (request.status === 'in_progress') throw new DomainError('wrong_stage')
    await client.query('delete from visits where request_id = $1', [requestId])
    await client.query(
      `update offers set status = 'withdrawn', responded_at = now()
       where request_id = $1 and status in ('pending', 'accepted')`,
      [requestId],
    )
    await client.query(
      `update visit_requests set status = 'cancelled', updated_at = now() where id = $1`,
      [requestId],
    )
    await addEvent(client, requestId, actorId, 'cancelled', reason.trim())
  })
}

/** Record what the senior said when asked whether the volunteer should come again. */
export async function recordFollowUp(
  actorId: string,
  requestId: string,
  comeAgain: boolean,
  note: string,
): Promise<void> {
  await requireCoordinator(actorId)
  await transaction(async (client) => {
    const request = await lockRequest(client, requestId)
    if (request.status !== 'completed') throw new DomainError('wrong_stage')
    await client.query(
      `update visits set come_again = $2, follow_up_note = $3, followed_up_at = now()
       where request_id = $1`,
      [requestId, comeAgain, note.trim()],
    )
    await addEvent(
      client,
      requestId,
      actorId,
      'follow_up',
      [comeAgain ? 'Would like them to come again.' : 'Not asking for another visit for now.', note.trim()]
        .filter(Boolean)
        .join(' '),
    )
  })
}

export type RequestListItem = {
  id: string
  seniorName: string
  kind: RequestKind
  neighborhood: string
  preferredTime: string
  status: RequestStatus
  source: RequestSource
  createdAt: Date
  volunteerName: string | null
  followedUp: boolean
  comeAgain: boolean | null
  pendingOffers: number
  declinedOffers: number
  openConcerns: number
}

export async function listRequests(actorId: string): Promise<RequestListItem[]> {
  await requireCoordinator(actorId)
  const rows = await query<{
    id: string
    senior_name: string
    kind: RequestKind
    neighborhood: string
    preferred_time: string
    status: RequestStatus
    source: RequestSource
    created_at: Date
    volunteer_name: string | null
    followed_up_at: Date | null
    come_again: boolean | null
    pending_offers: number
    declined_offers: number
    open_concerns: number
  }>(
    `select r.id, r.senior_name, r.kind, r.neighborhood, r.preferred_time, r.status, r.source,
            r.created_at,
            vp.full_name as volunteer_name, v.followed_up_at, v.come_again,
            (select count(*)::int from offers o
              where o.request_id = r.id and o.status = 'pending') as pending_offers,
            (select count(*)::int from offers o
              where o.request_id = r.id and o.status = 'declined') as declined_offers,
            (select count(*)::int from concerns c
              where c.request_id = r.id and c.resolved_at is null) as open_concerns
     from visit_requests r
     left join visits v on v.request_id = r.id
     left join people vp on vp.id = v.volunteer_id
     order by r.created_at`,
  )
  return rows.map((row) => ({
    id: row.id,
    seniorName: row.senior_name,
    kind: row.kind,
    neighborhood: row.neighborhood,
    preferredTime: row.preferred_time,
    status: row.status,
    source: row.source,
    createdAt: row.created_at,
    volunteerName: row.volunteer_name,
    followedUp: row.followed_up_at !== null,
    comeAgain: row.come_again,
    pendingOffers: row.pending_offers,
    declinedOffers: row.declined_offers,
    openConcerns: row.open_concerns,
  }))
}

export type RequestDetail = {
  id: string
  seniorName: string
  seniorPhone: string
  kind: RequestKind
  summary: string
  privateNotes: string
  neighborhood: string
  address: string
  preferredTime: string
  source: RequestSource
  status: RequestStatus
  createdAt: Date
  offers: { id: string; volunteerName: string; status: OfferStatus; respondedAt: Date | null }[]
  visit: {
    volunteerName: string
    volunteerPhone: string
    checkedInAt: Date | null
    checkedOutAt: Date | null
    comeAgain: boolean | null
    followUpNote: string
    followedUpAt: Date | null
  } | null
  events: { id: string; kind: string; note: string; actorName: string | null; createdAt: Date }[]
  /** Texts they sent to the line, oldest first. */
  texts: { id: string; body: string; receivedAt: Date }[]
  concerns: {
    id: string
    message: string
    raisedByName: string
    createdAt: Date
    resolvedAt: Date | null
    resolutionNote: string
  }[]
}

export async function getRequest(actorId: string, requestId: string): Promise<RequestDetail | null> {
  await requireCoordinator(actorId)
  if (!isUuid(requestId)) return null
  const request = await queryOne<{
    id: string
    senior_name: string
    senior_phone: string
    kind: RequestKind
    summary: string
    private_notes: string
    neighborhood: string
    address: string
    preferred_time: string
    source: RequestSource
    status: RequestStatus
    created_at: Date
  }>(
    `select id, senior_name, senior_phone, kind, summary, private_notes, neighborhood, address,
            preferred_time, source, status, created_at
     from visit_requests where id = $1`,
    [requestId],
  )
  if (!request) return null

  const [offers, visit, events, concerns, texts] = await Promise.all([
    query<{ id: string; volunteer_name: string; status: OfferStatus; responded_at: Date | null }>(
      `select o.id, p.full_name as volunteer_name, o.status, o.responded_at
       from offers o join people p on p.id = o.volunteer_id
       where o.request_id = $1 order by o.created_at, p.full_name`,
      [requestId],
    ),
    queryOne<{
      volunteer_name: string
      volunteer_phone: string
      checked_in_at: Date | null
      checked_out_at: Date | null
      come_again: boolean | null
      follow_up_note: string
      followed_up_at: Date | null
    }>(
      `select p.full_name as volunteer_name, p.phone as volunteer_phone, v.checked_in_at,
              v.checked_out_at, v.come_again, v.follow_up_note, v.followed_up_at
       from visits v join people p on p.id = v.volunteer_id
       where v.request_id = $1`,
      [requestId],
    ),
    query<{ id: string; kind: string; note: string; actor_name: string | null; created_at: Date }>(
      `select e.id, e.kind, e.note, p.full_name as actor_name, e.created_at
       from request_events e left join people p on p.id = e.actor_id
       where e.request_id = $1 order by e.created_at, e.id`,
      [requestId],
    ),
    query<{
      id: string
      message: string
      raised_by_name: string
      created_at: Date
      resolved_at: Date | null
      resolution_note: string
    }>(
      `select c.id, c.message, p.full_name as raised_by_name, c.created_at, c.resolved_at,
              c.resolution_note
       from concerns c join people p on p.id = c.raised_by
       where c.request_id = $1 order by c.created_at`,
      [requestId],
    ),
    query<{ id: string; body: string; received_at: Date }>(
      'select id, body, received_at from inbound_texts where request_id = $1 order by received_at, id',
      [requestId],
    ),
  ])

  return {
    id: request.id,
    seniorName: request.senior_name,
    seniorPhone: request.senior_phone,
    kind: request.kind,
    summary: request.summary,
    privateNotes: request.private_notes,
    neighborhood: request.neighborhood,
    address: request.address,
    preferredTime: request.preferred_time,
    source: request.source,
    status: request.status,
    createdAt: request.created_at,
    offers: offers.map((offer) => ({
      id: offer.id,
      volunteerName: offer.volunteer_name,
      status: offer.status,
      respondedAt: offer.responded_at,
    })),
    visit: visit && {
      volunteerName: visit.volunteer_name,
      volunteerPhone: visit.volunteer_phone,
      checkedInAt: visit.checked_in_at,
      checkedOutAt: visit.checked_out_at,
      comeAgain: visit.come_again,
      followUpNote: visit.follow_up_note,
      followedUpAt: visit.followed_up_at,
    },
    events: events.map((event) => ({
      id: event.id,
      kind: event.kind,
      note: event.note,
      actorName: event.actor_name,
      createdAt: event.created_at,
    })),
    concerns: concerns.map((concern) => ({
      id: concern.id,
      message: concern.message,
      raisedByName: concern.raised_by_name,
      createdAt: concern.created_at,
      resolvedAt: concern.resolved_at,
      resolutionNote: concern.resolution_note,
    })),
    texts: texts.map((text) => ({ id: text.id, body: text.body, receivedAt: text.received_at })),
  }
}

export type OpenConcern = {
  id: string
  requestId: string
  seniorName: string
  raisedByName: string
  message: string
  createdAt: Date
}

export async function listOpenConcerns(actorId: string): Promise<OpenConcern[]> {
  await requireCoordinator(actorId)
  const rows = await query<{
    id: string
    request_id: string
    senior_name: string
    raised_by_name: string
    message: string
    created_at: Date
  }>(
    `select c.id, c.request_id, r.senior_name, p.full_name as raised_by_name, c.message, c.created_at
     from concerns c
     join visit_requests r on r.id = c.request_id
     join people p on p.id = c.raised_by
     where c.resolved_at is null
     order by c.created_at`,
  )
  return rows.map((row) => ({
    id: row.id,
    requestId: row.request_id,
    seniorName: row.senior_name,
    raisedByName: row.raised_by_name,
    message: row.message,
    createdAt: row.created_at,
  }))
}

/** Close a concern and say what was done about it. Returns the request it belongs to. */
export async function resolveConcern(
  actorId: string,
  concernId: string,
  note: string,
): Promise<string> {
  await requireCoordinator(actorId)
  if (!isUuid(concernId)) throw new DomainError('not_found')
  return transaction(async (client) => {
    const concern = await queryOne<{ request_id: string }>(
      `update concerns set resolved_at = now(), resolved_by = $2, resolution_note = $3
       where id = $1 and resolved_at is null
       returning request_id`,
      [concernId, actorId, note.trim()],
      client,
    )
    if (!concern) throw new DomainError('not_found')
    await addEvent(client, concern.request_id, actorId, 'concern_resolved', note.trim())
    return concern.request_id
  })
}
