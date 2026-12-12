import { seed, ORGS, type State, type StoredPerson, type StoredRequest } from './seed'
import type { DomainErrorCode } from '@/lib/errors'
import { firstName } from '@/lib/format'
import type { SuccessCode } from '@/lib/notices'
import type { Organization, VolunteerSummary } from '@/lib/people'
import type {
  OpenConcern,
  RequestDetail,
  RequestInput,
  RequestListItem,
  VolunteerSuggestion,
} from '@/lib/requests'
import { UNKNOWN_TEXTER, needsAddress, type Person, type RequestKind, type RequestSource } from '@/lib/types'
import type { HistoryItem, OfferCard, UpcomingVisit, VisitForVolunteer } from '@/lib/visits'
import type { AppActions } from '@/ui/app-context'

/*
 * The preview's stand-in for the server: the same rules as lib/requests.ts and lib/visits.ts,
 * applied to data held in memory. The real app enforces these in the database.
 */

const DAY = 24 * 3600 * 1000

let state: State = seed()
const listeners = new Set<() => void>()

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getState(): State {
  return state
}

function changed() {
  state = { ...state, version: state.version + 1 }
  listeners.forEach((listener) => listener())
}

export function go(path: string, notice: SuccessCode | DomainErrorCode | null = null) {
  state.path = path
  state.notice = notice
  changed()
  window.scrollTo(0, 0)
}

export function startOver() {
  state = seed()
  changed()
  window.scrollTo(0, 0)
}

// ---------- Reading ----------

const person = (id: string | null) => state.people.find((p) => p.id === id)
const request = (id: string) => state.requests.find((r) => r.id === id)
const date = (at: number | null) => (at === null ? null : new Date(at))
const eligible = (p: StoredPerson) => p.role === 'volunteer' && p.active && p.vetted !== null
const nameOf = (id: string | null) => person(id)?.fullName ?? 'Someone'

function toPerson(p: StoredPerson): Person {
  return {
    id: p.id,
    role: p.role,
    fullName: p.fullName,
    phone: p.phone,
    organizationName: p.org,
    neighborhood: p.neighborhood,
    vetted: p.vetted !== null,
    active: p.active,
  }
}

export function currentPerson(): Person | null {
  const p = person(state.me)
  return p ? toPerson(p) : null
}

export function listPeople(): Person[] {
  return state.people.filter((p) => p.active).map(toPerson)
}

export function goodwillTotal(volunteerId: string): number {
  return state.requests.filter((r) => r.visit?.volunteerId === volunteerId && r.visit.checkedOutAt).length
}

export function listRequests(): RequestListItem[] {
  return [...state.requests]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((r) => ({
      id: r.id,
      seniorName: r.seniorName,
      kind: r.kind,
      neighborhood: r.neighborhood,
      preferredTime: r.preferredTime,
      status: r.status,
      source: r.source,
      createdAt: new Date(r.createdAt),
      volunteerName: r.visit ? nameOf(r.visit.volunteerId) : null,
      followedUp: Boolean(r.visit?.followedUpAt),
      comeAgain: r.visit?.comeAgain ?? null,
      pendingOffers: r.offers.filter((o) => o.status === 'pending').length,
      declinedOffers: r.offers.filter((o) => o.status === 'declined').length,
      openConcerns: r.concerns.filter((c) => !c.resolvedAt).length,
    }))
}

export function listOpenConcerns(): OpenConcern[] {
  return state.requests.flatMap((r) =>
    r.concerns
      .filter((c) => !c.resolvedAt)
      .map((c) => ({
        id: c.id,
        requestId: r.id,
        seniorName: r.seniorName,
        raisedByName: nameOf(c.raisedBy),
        message: c.message,
        createdAt: new Date(c.at),
      })),
  )
}

export function getRequest(id: string): RequestDetail | null {
  const r = request(id)
  if (!r) return null
  return {
    id: r.id,
    seniorName: r.seniorName,
    seniorPhone: r.seniorPhone,
    kind: r.kind,
    summary: r.summary,
    privateNotes: r.privateNotes,
    neighborhood: r.neighborhood,
    address: r.address,
    preferredTime: r.preferredTime,
    source: r.source,
    status: r.status,
    createdAt: new Date(r.createdAt),
    offers: r.offers.map((o) => ({
      id: `${r.id}:${o.volunteerId}`,
      volunteerName: nameOf(o.volunteerId),
      status: o.status,
      respondedAt: null,
    })),
    visit: r.visit
      ? {
          volunteerName: nameOf(r.visit.volunteerId),
          volunteerPhone: person(r.visit.volunteerId)?.phone ?? '',
          checkedInAt: date(r.visit.checkedInAt),
          checkedOutAt: date(r.visit.checkedOutAt),
          comeAgain: r.visit.comeAgain,
          followUpNote: r.visit.followUpNote,
          followedUpAt: date(r.visit.followedUpAt),
        }
      : null,
    events: r.events.map((e, index) => ({
      id: `${r.id}-e${index}`,
      kind: e.kind,
      note: e.note,
      actorName: e.actorId ? nameOf(e.actorId) : null,
      createdAt: new Date(e.at),
    })),
    concerns: r.concerns.map((c) => ({
      id: c.id,
      message: c.message,
      raisedByName: nameOf(c.raisedBy),
      createdAt: new Date(c.at),
      resolvedAt: date(c.resolvedAt),
      resolutionNote: c.resolutionNote,
    })),
    texts: r.texts.map((t, index) => ({ id: `${r.id}-t${index}`, body: t.body, receivedAt: new Date(t.at) })),
  }
}

/** Screened, active volunteers who have not been offered this request yet. */
export function suggestVolunteers(id: string): VolunteerSuggestion[] {
  const r = request(id)
  if (!r) return []
  const monthAgo = Date.now() - 30 * DAY
  return state.people
    .filter((p) => eligible(p) && !r.offers.some((o) => o.volunteerId === p.id))
    .map((p) => ({
      id: p.id,
      fullName: p.fullName,
      organizationName: p.org,
      neighborhood: p.neighborhood,
      nearby: p.neighborhood === r.neighborhood,
      recentVisits: state.requests.filter(
        (x) => x.visit?.volunteerId === p.id && x.visit.createdAt > monthAgo,
      ).length,
    }))
    .sort(
      (a, b) =>
        Number(b.nearby) - Number(a.nearby) ||
        a.recentVisits - b.recentVisits ||
        a.fullName.localeCompare(b.fullName),
    )
}

export function listVolunteers(): VolunteerSummary[] {
  return state.people
    .filter((p) => p.role === 'volunteer')
    .map((p) => ({
      id: p.id,
      fullName: p.fullName,
      phone: p.phone,
      organizationName: p.org,
      neighborhood: p.neighborhood,
      vettingConfirmedOn: date(p.vetted),
      active: p.active,
      visitsCompleted: goodwillTotal(p.id),
      goodwill: goodwillTotal(p.id),
    }))
}

export function listOrganizations(): Organization[] {
  return ORGS.map((name) => ({ id: name, name }))
}

/** Open offers for this volunteer: first name and neighborhood only. */
export function listOffers(volunteerId: string): OfferCard[] {
  return state.requests
    .filter(
      (r) =>
        r.status === 'offered' &&
        r.offers.some((o) => o.volunteerId === volunteerId && o.status === 'pending'),
    )
    .map((r) => ({
      id: `${r.id}:${volunteerId}`,
      firstName: firstName(r.seniorName),
      kind: r.kind,
      summary: r.summary,
      neighborhood: r.neighborhood,
      preferredTime: r.preferredTime,
      offeredAt: new Date(r.createdAt),
    }))
}

export function listUpcomingVisits(volunteerId: string): UpcomingVisit[] {
  return state.requests
    .filter(
      (r) => r.visit?.volunteerId === volunteerId && (r.status === 'matched' || r.status === 'in_progress'),
    )
    .map((r) => ({
      id: r.id,
      firstName: firstName(r.seniorName),
      kind: r.kind,
      neighborhood: r.neighborhood,
      preferredTime: r.preferredTime,
      underWay: r.status === 'in_progress',
    }))
}

/** One of this volunteer's own visits. Contact details stop being returned once it is finished. */
export function getVisit(volunteerId: string, id: string): VisitForVolunteer | null {
  const r = request(id)
  if (!r || !r.visit || r.visit.volunteerId !== volunteerId) return null
  if (!['matched', 'in_progress', 'completed'].includes(r.status)) return null
  const stage = r.status === 'matched' ? 'upcoming' : r.status === 'in_progress' ? 'under_way' : 'finished'
  return {
    id: r.id,
    stage,
    firstName: firstName(r.seniorName),
    kind: r.kind,
    summary: r.summary,
    neighborhood: r.neighborhood,
    preferredTime: r.preferredTime,
    checkedInAt: date(r.visit.checkedInAt),
    checkedOutAt: date(r.visit.checkedOutAt),
    contact:
      stage === 'finished' ? null : { fullName: r.seniorName, phone: r.seniorPhone, address: r.address },
  }
}

export function listHistory(volunteerId: string): HistoryItem[] {
  return state.requests
    .filter((r) => r.visit?.volunteerId === volunteerId && r.visit.checkedOutAt)
    .sort((a, b) => (b.visit?.checkedOutAt ?? 0) - (a.visit?.checkedOutAt ?? 0))
    .map((r) => ({
      visitId: r.id,
      firstName: firstName(r.seniorName),
      kind: r.kind,
      neighborhood: r.neighborhood,
      finishedAt: new Date(r.visit?.checkedOutAt ?? 0),
      points: 1,
      comeAgain: r.visit?.comeAgain ?? null,
    }))
}

// ---------- Changing ----------

/**
 * Stands in for a senior texting the line (the real app receives these from the text provider,
 * see lib/texts.ts). A second text from a number still awaiting its callback joins that request.
 */
export function simulateText() {
  const from = '555-0177'
  const waiting = state.requests.find(
    (r) => r.seniorPhone === from && r.source === 'text' && r.status === 'new',
  )
  const at = Date.now()
  if (waiting) {
    waiting.texts.push({ body: 'Mornings are best for me. Thank you.', at })
    waiting.events.push({ actorId: null, kind: 'texted_again', note: '', at })
    return go(requestPage(waiting.id))
  }
  state.counter += 1
  const r: StoredRequest = {
    id: `r${state.counter}`,
    seniorName: UNKNOWN_TEXTER,
    seniorPhone: from,
    kind: 'company',
    summary: '',
    privateNotes: '',
    neighborhood: '',
    address: '',
    preferredTime: '',
    source: 'text',
    status: 'new',
    createdAt: at,
    offers: [],
    visit: null,
    events: [{ actorId: null, kind: 'texted', note: '', at }],
    concerns: [],
    texts: [{ body: 'Hi, it is Otis from Old Town. I would like some help with my groceries this week.', at }],
  }
  state.requests.push(r)
  go(requestPage(r.id))
}

const text = (formData: FormData, name: string) => {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function addEvent(r: StoredRequest, kind: string, note = '') {
  r.events.push({ actorId: state.me, kind, note, at: Date.now() })
}

function readRequest(formData: FormData): RequestInput | null {
  const input: RequestInput = {
    seniorName: text(formData, 'seniorName'),
    seniorPhone: text(formData, 'seniorPhone'),
    kind: text(formData, 'kind') as RequestKind,
    summary: text(formData, 'summary'),
    privateNotes: text(formData, 'privateNotes'),
    neighborhood: text(formData, 'neighborhood'),
    address: text(formData, 'address'),
    preferredTime: text(formData, 'preferredTime'),
    source: text(formData, 'source') as RequestSource,
  }
  const complete =
    input.seniorName &&
    input.seniorName !== UNKNOWN_TEXTER &&
    input.seniorPhone &&
    input.neighborhood &&
    input.summary
  return complete ? input : null
}

const requestPage = (id: string) => `/coordinator/requests/${id}`
const visitPage = (id: string) => `/volunteer/visits/${id}`

function asCoordinator(): boolean {
  if (person(state.me)?.role === 'coordinator') return true
  go('/')
  return false
}

function asVolunteer(): StoredPerson | null {
  const p = person(state.me)
  if (p?.role === 'volunteer') return p
  go('/')
  return null
}

/** The volunteer's own visit, if it is at one of the given stages. */
function ownVisit(formData: FormData, statuses: string[]): StoredRequest | null {
  const volunteer = asVolunteer()
  if (!volunteer) return null
  const r = request(text(formData, 'visitId'))
  if (!r || r.visit?.volunteerId !== volunteer.id) {
    go('/volunteer', 'not_found')
    return null
  }
  if (!statuses.includes(r.status)) {
    go(visitPage(r.id), 'wrong_stage')
    return null
  }
  return r
}

export const actions: AppActions = {
  signIn(formData) {
    const p = person(text(formData, 'personId'))
    if (!p || !p.active) return
    state.me = p.id
    go(p.role === 'coordinator' ? '/coordinator' : '/volunteer')
  },

  signOut() {
    state.me = null
    go('/')
  },

  createRequest(formData) {
    if (!asCoordinator()) return
    const input = readRequest(formData)
    if (!input) return go('/coordinator/requests/new', 'missing_fields')
    state.counter += 1
    const r: StoredRequest = {
      id: `r${state.counter}`,
      ...input,
      status: 'new',
      createdAt: Date.now(),
      offers: [],
      visit: null,
      events: [],
      concerns: [],
      texts: [],
    }
    state.requests.push(r)
    addEvent(r, 'created')
    go(requestPage(r.id), 'request_logged')
  },

  saveRequest(formData) {
    if (!asCoordinator()) return
    const r = request(text(formData, 'requestId'))
    if (!r) return go('/coordinator', 'not_found')
    if (r.status === 'completed' || r.status === 'cancelled') return go(requestPage(r.id), 'already_closed')
    const input = readRequest(formData)
    if (!input) return go(requestPage(r.id), 'missing_fields')
    const confirming = text(formData, 'intent') === 'confirm' && r.status === 'new'
    if ((confirming || r.status !== 'new') && needsAddress(input.kind) && !input.address) {
      return go(requestPage(r.id), 'address_required')
    }
    Object.assign(r, input)
    if (confirming) r.status = 'confirmed'
    addEvent(r, confirming ? 'confirmed' : 'updated')
    go(requestPage(r.id), confirming ? 'request_confirmed' : 'request_saved')
  },

  offer(formData) {
    if (!asCoordinator()) return
    const r = request(text(formData, 'requestId'))
    if (!r) return go('/coordinator', 'not_found')
    if (r.status !== 'confirmed' && r.status !== 'offered') return go(requestPage(r.id), 'not_ready_to_offer')
    const chosen = formData
      .getAll('volunteerId')
      .filter((v): v is string => typeof v === 'string')
      .filter((id) => !r.offers.some((o) => o.volunteerId === id))
    if (chosen.length === 0) return go(requestPage(r.id), 'no_volunteers_chosen')
    if (!chosen.every((id) => { const p = person(id); return p && eligible(p) })) {
      return go(requestPage(r.id), 'volunteer_not_eligible')
    }
    chosen.forEach((id) => r.offers.push({ volunteerId: id, status: 'pending' }))
    r.status = 'offered'
    addEvent(r, 'offered', `Offered to ${chosen.length} volunteer${chosen.length === 1 ? '' : 's'}`)
    go(requestPage(r.id), 'offers_sent')
  },

  cancel(formData) {
    if (!asCoordinator()) return
    const r = request(text(formData, 'requestId'))
    if (!r) return go('/coordinator', 'not_found')
    if (r.status === 'completed' || r.status === 'cancelled') return go(requestPage(r.id), 'already_closed')
    if (r.status === 'in_progress') return go(requestPage(r.id), 'wrong_stage')
    r.visit = null
    r.offers.forEach((o) => {
      if (o.status === 'pending' || o.status === 'accepted') o.status = 'withdrawn'
    })
    r.status = 'cancelled'
    addEvent(r, 'cancelled', text(formData, 'reason'))
    go(requestPage(r.id), 'request_cancelled')
  },

  followUp(formData) {
    if (!asCoordinator()) return
    const r = request(text(formData, 'requestId'))
    if (!r) return go('/coordinator', 'not_found')
    if (r.status !== 'completed' || !r.visit || r.visit.followedUpAt) return go(requestPage(r.id), 'wrong_stage')
    const comeAgain = text(formData, 'comeAgain') === 'yes'
    const note = text(formData, 'note')
    Object.assign(r.visit, { comeAgain, followUpNote: note, followedUpAt: Date.now() })
    addEvent(
      r,
      'follow_up',
      [comeAgain ? 'Would like them to come again.' : 'Not asking for another visit for now.', note]
        .filter(Boolean)
        .join(' '),
    )
    go(requestPage(r.id), 'follow_up_saved')
  },

  resolveConcern(formData) {
    if (!asCoordinator()) return
    const id = text(formData, 'concernId')
    const r = state.requests.find((x) => x.concerns.some((c) => c.id === id))
    const concern = r?.concerns.find((c) => c.id === id)
    if (!r || !concern || concern.resolvedAt) return go('/coordinator', 'not_found')
    concern.resolvedAt = Date.now()
    concern.resolutionNote = text(formData, 'note')
    addEvent(r, 'concern_resolved', concern.resolutionNote)
    go(requestPage(r.id), 'concern_resolved')
  },

  addVolunteer(formData) {
    if (!asCoordinator()) return
    const fullName = text(formData, 'fullName')
    const neighborhood = text(formData, 'neighborhood')
    const org = text(formData, 'organizationId')
    if (!fullName || !neighborhood || !ORGS.includes(org)) return go('/coordinator/volunteers', 'missing_fields')
    state.counter += 1
    state.people.push({
      id: `p${state.counter}`,
      role: 'volunteer',
      fullName,
      phone: text(formData, 'phone'),
      org,
      neighborhood,
      vetted: text(formData, 'vettingConfirmed') === 'yes' ? Date.now() : null,
      active: true,
    })
    go('/coordinator/volunteers', 'volunteer_added')
  },

  respondToOffer(formData) {
    const volunteer = asVolunteer()
    if (!volunteer) return
    const [requestId] = text(formData, 'offerId').split(':')
    const r = request(requestId)
    const offer = r?.offers.find((o) => o.volunteerId === volunteer.id)
    if (!r || !offer) return go('/volunteer', 'not_found')
    if (!eligible(volunteer)) return go('/volunteer', 'volunteer_not_eligible')
    if (offer.status === 'withdrawn' || r.visit) return go('/volunteer', 'already_taken')
    if (offer.status !== 'pending' || r.status !== 'offered') return go('/volunteer', 'offer_closed')

    if (text(formData, 'answer') !== 'accept') {
      offer.status = 'declined'
      addEvent(r, 'declined')
      // If everyone has said no, it goes back to the coordinator to offer again.
      if (!r.offers.some((o) => o.status === 'pending')) r.status = 'confirmed'
      return go('/volunteer', 'declined')
    }
    // First yes wins: everyone else's offer is withdrawn.
    r.offers.forEach((o) => {
      if (o === offer) o.status = 'accepted'
      else if (o.status === 'pending') o.status = 'withdrawn'
    })
    r.visit = {
      volunteerId: volunteer.id,
      createdAt: Date.now(),
      checkedInAt: null,
      checkedOutAt: null,
      comeAgain: null,
      followUpNote: '',
      followedUpAt: null,
    }
    r.status = 'matched'
    addEvent(r, 'accepted')
    go(visitPage(r.id), 'accepted')
  },

  checkIn(formData) {
    const r = ownVisit(formData, ['matched'])
    if (!r || !r.visit) return
    r.visit.checkedInAt = Date.now()
    r.status = 'in_progress'
    addEvent(r, 'checked_in')
    go(visitPage(r.id), 'checked_in')
  },

  checkOut(formData) {
    const r = ownVisit(formData, ['in_progress'])
    if (!r || !r.visit) return
    // Goodwill is counted from finished visits, so it is earned here and only once.
    r.visit.checkedOutAt = Date.now()
    r.status = 'completed'
    addEvent(r, 'checked_out')
    go(visitPage(r.id), 'checked_out')
  },

  releaseVisit(formData) {
    const r = ownVisit(formData, ['matched'])
    if (!r || !r.visit) return
    const offer = r.offers.find((o) => o.volunteerId === r.visit?.volunteerId)
    if (offer) offer.status = 'declined'
    r.visit = null
    r.status = 'confirmed'
    addEvent(r, 'released')
    go('/volunteer', 'released')
  },

  raiseConcern(formData) {
    const r = ownVisit(formData, ['matched', 'in_progress', 'completed'])
    if (!r) return
    const message = text(formData, 'message')
    if (!message) return go(visitPage(r.id), 'missing_fields')
    state.counter += 1
    r.concerns.push({
      id: `c${state.counter}`,
      raisedBy: state.me ?? '',
      message,
      at: Date.now(),
      resolvedAt: null,
      resolutionNote: '',
    })
    addEvent(r, 'concern')
    go(visitPage(r.id), 'concern_sent')
  },
}
