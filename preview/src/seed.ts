import { UNKNOWN_TEXTER, type RequestKind, type RequestSource, type RequestStatus, type OfferStatus } from '@/lib/types'

/*
 * Made-up data for the browser-only preview. It mirrors scripts/seed.mjs, and lives in memory,
 * so every reload starts again from here.
 */

export type StoredPerson = {
  id: string
  role: 'coordinator' | 'volunteer'
  fullName: string
  phone: string
  org: string | null
  neighborhood: string
  /** When their organization confirmed their screening, as a timestamp. */
  vetted: number | null
  active: boolean
}

export type StoredEvent = { actorId: string | null; kind: string; note: string; at: number }

export type StoredRequest = {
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
  createdAt: number
  offers: { volunteerId: string; status: OfferStatus }[]
  visit: {
    volunteerId: string
    createdAt: number
    checkedInAt: number | null
    checkedOutAt: number | null
    comeAgain: boolean | null
    followUpNote: string
    followedUpAt: number | null
  } | null
  events: StoredEvent[]
  texts: { body: string; at: number }[]
  concerns: {
    id: string
    raisedBy: string
    message: string
    at: number
    resolvedAt: number | null
    resolutionNote: string
  }[]
}

export type State = {
  people: StoredPerson[]
  requests: StoredRequest[]
  counter: number
  /** Who is signed in. */
  me: string | null
  path: string
  notice: string | null
  /** Goes up on every change, so screens know to redraw. */
  version: number
}

export const ORGS = ['Maple Heights Senior Center', 'Riverbend Neighbors Village', 'Grace Street Community Pantry']

const HOUR = 3600 * 1000
const DAY = 24 * HOUR

export function seed(): State {
  const now = Date.now()
  const h = (n: number) => now - n * HOUR
  const d = (n: number) => now - n * DAY
  let counter = 0
  const nextId = () => 'r' + ++counter

  const people: StoredPerson[] = [
    { id: 'priya', role: 'coordinator', fullName: 'Priya Raman', phone: '555-0100', org: null, neighborhood: 'Maple Heights', vetted: null, active: true },
    { id: 'marcus', role: 'volunteer', fullName: 'Marcus Bell', phone: '555-0121', org: ORGS[0], neighborhood: 'Maple Heights', vetted: d(120), active: true },
    { id: 'sofia', role: 'volunteer', fullName: 'Sofia Alvarez', phone: '555-0122', org: ORGS[0], neighborhood: 'Maple Heights', vetted: d(90), active: true },
    { id: 'jin', role: 'volunteer', fullName: 'Jin Park', phone: '555-0123', org: ORGS[1], neighborhood: 'Riverbend', vetted: d(200), active: true },
    { id: 'amara', role: 'volunteer', fullName: 'Amara Osei', phone: '555-0124', org: ORGS[1], neighborhood: 'Riverbend', vetted: d(45), active: true },
    { id: 'liam', role: 'volunteer', fullName: 'Liam Fitzgerald', phone: '555-0125', org: ORGS[2], neighborhood: 'Old Town', vetted: d(60), active: true },
    { id: 'nora', role: 'volunteer', fullName: 'Nora Haddad', phone: '555-0126', org: ORGS[2], neighborhood: 'Old Town', vetted: d(30), active: true },
    { id: 'caleb', role: 'volunteer', fullName: 'Caleb Wright', phone: '555-0127', org: ORGS[2], neighborhood: 'Old Town', vetted: null, active: true },
    { id: 'helen', role: 'volunteer', fullName: 'Helen Zhou', phone: '555-0128', org: ORGS[0], neighborhood: 'Maple Heights', vetted: d(300), active: false },
  ]

  const requests: StoredRequest[] = []
  const add = (row: Partial<StoredRequest> & Pick<StoredRequest, 'seniorName' | 'seniorPhone' | 'kind' | 'summary' | 'neighborhood' | 'status' | 'createdAt'>) => {
    const request: StoredRequest = {
      id: nextId(), privateNotes: '', address: '', preferredTime: '', source: 'phone',
      offers: [], visit: null, events: [], concerns: [], texts: [], ...row,
    }
    requests.push(request)
    return request
  }

  add({
    seniorName: 'Dorothy Whitfield', seniorPhone: '555-0141', kind: 'company',
    summary: 'Would like someone to sit and talk for an hour. Enjoys crosswords.',
    neighborhood: 'Maple Heights', preferredTime: 'A weekday afternoon', status: 'new', createdAt: h(2),
    events: [{ actorId: 'priya', kind: 'created', note: '', at: h(2) }],
  })
  add({
    seniorName: UNKNOWN_TEXTER, seniorPhone: '555-0151', kind: 'company', summary: '', neighborhood: '',
    status: 'new', source: 'text', createdAt: h(1),
    texts: [{ body: 'Hello, this is Beatrice on Ferry Lane. Could someone come by for a chat one afternoon?', at: h(1) }],
    events: [{ actorId: null, kind: 'texted', note: '', at: h(1) }],
  })
  add({
    seniorName: 'Harold Jennings', seniorPhone: '555-0142', kind: 'groceries',
    summary: 'Needs a hand getting a few groceries home from the corner market.',
    privateNotes: 'Message was hard to hear. Daughter may have called on his behalf.',
    neighborhood: 'Riverbend', preferredTime: 'This week', status: 'new', source: 'family', createdAt: h(31),
    events: [{ actorId: 'priya', kind: 'created', note: '', at: h(31) }],
  })
  add({
    seniorName: 'Eleanor Brooks', seniorPhone: '555-0143', kind: 'walk',
    summary: 'A slow walk around Linden Park and a sit on the bench. Uses a cane.',
    neighborhood: 'Maple Heights', address: '14 Linden Court, Apt 2B', preferredTime: 'Thursday morning',
    status: 'confirmed', createdAt: h(20),
    events: [
      { actorId: 'priya', kind: 'created', note: '', at: h(20) },
      { actorId: 'priya', kind: 'confirmed', note: '', at: h(5) },
    ],
  })
  add({
    seniorName: 'Walter Kowalski', seniorPhone: '555-0144', kind: 'company',
    summary: 'Retired bus driver who would like company and a game of checkers.',
    neighborhood: 'Old Town', address: '302 Grace Street', preferredTime: 'Saturday afternoon',
    status: 'offered', createdAt: h(40),
    offers: [{ volunteerId: 'liam', status: 'pending' }, { volunteerId: 'nora', status: 'pending' }],
    events: [
      { actorId: 'priya', kind: 'created', note: '', at: h(40) },
      { actorId: 'priya', kind: 'confirmed', note: '', at: h(28) },
      { actorId: 'priya', kind: 'offered', note: 'Offered to 2 volunteers', at: h(27) },
    ],
  })
  add({
    seniorName: 'Ruth Okafor', seniorPhone: '555-0145', kind: 'walk',
    summary: 'A walk along the river path. Likes to talk about gardening.',
    neighborhood: 'Riverbend', address: '77 Ferry Lane', preferredTime: 'Friday at 10am',
    status: 'matched', createdAt: d(3),
    offers: [{ volunteerId: 'jin', status: 'accepted' }, { volunteerId: 'amara', status: 'withdrawn' }],
    visit: { volunteerId: 'jin', createdAt: h(30), checkedInAt: null, checkedOutAt: null, comeAgain: null, followUpNote: '', followedUpAt: null },
    events: [
      { actorId: 'priya', kind: 'created', note: '', at: d(3) },
      { actorId: 'priya', kind: 'confirmed', note: '', at: d(2) },
      { actorId: 'priya', kind: 'offered', note: 'Offered to 2 volunteers', at: d(2) },
      { actorId: 'jin', kind: 'accepted', note: '', at: h(30) },
    ],
  })

  const finished = (
    row: Pick<StoredRequest, 'seniorName' | 'seniorPhone' | 'kind' | 'summary' | 'neighborhood'> & Partial<StoredRequest>,
    volunteerId: string,
    daysBack: number,
    followUp: { comeAgain: boolean; note: string } | null,
  ) => {
    const start = h(daysBack * 24 + 1)
    const end = d(daysBack)
    add({
      ...row, status: 'completed', createdAt: d(daysBack + 3),
      offers: [{ volunteerId, status: 'accepted' }],
      visit: {
        volunteerId, createdAt: d(daysBack + 1), checkedInAt: start, checkedOutAt: end,
        comeAgain: followUp ? followUp.comeAgain : null,
        followUpNote: followUp ? followUp.note : '',
        followedUpAt: followUp ? h(daysBack * 24 - 3) : null,
      },
      events: [
        { actorId: 'priya', kind: 'created', note: '', at: d(daysBack + 3) },
        { actorId: 'priya', kind: 'confirmed', note: '', at: d(daysBack + 2) },
        { actorId: 'priya', kind: 'offered', note: 'Offered to 1 volunteer', at: d(daysBack + 2) },
        { actorId: volunteerId, kind: 'accepted', note: '', at: d(daysBack + 1) },
        { actorId: volunteerId, kind: 'checked_in', note: '', at: start },
        { actorId: volunteerId, kind: 'checked_out', note: '', at: end },
        ...(followUp ? [{ actorId: 'priya', kind: 'follow_up', note: followUp.note, at: h(daysBack * 24 - 3) }] : []),
      ],
    })
  }
  finished({
    seniorName: 'Frank DeLuca', seniorPhone: '555-0146', kind: 'groceries',
    summary: 'Help carrying a weekly shop home from the market two blocks away.',
    neighborhood: 'Maple Heights', address: '9 Birch Row', preferredTime: 'Tuesday morning',
  }, 'marcus', 1, null)
  const mabel = {
    kind: 'company' as const,
    seniorName: 'Mabel Tran', seniorPhone: '555-0147',
    summary: 'Tea and a chat. Loves old movies.',
    neighborhood: 'Riverbend', address: '18 Willow Terrace', preferredTime: 'Sunday afternoon',
  }
  finished(mabel, 'jin', 6, { comeAgain: true, note: 'Said Jin was lovely and asked for the same day next week.' })
  finished(mabel, 'jin', 13, { comeAgain: true, note: 'Happy with the visit.' })
  finished({
    seniorName: 'George Pappas', seniorPhone: '555-0148', kind: 'walk',
    summary: 'A walk to the library and back.',
    neighborhood: 'Maple Heights', address: '51 Maple Avenue', preferredTime: 'Wednesday at 2pm',
  }, 'sofia', 4, { comeAgain: true, note: 'Would like Sofia again, any Wednesday.' })
  finished({
    seniorName: 'Irene Novak', seniorPhone: '555-0149', kind: 'phone_call',
    summary: 'A friendly phone call in the evening.',
    neighborhood: 'Old Town', preferredTime: 'Any evening',
  }, 'marcus', 9, { comeAgain: false, note: 'Enjoyed it but her niece is visiting for the month. Check back in January.' })
  add({
    seniorName: 'Stanley Moore', seniorPhone: '555-0150', kind: 'company',
    summary: 'Wanted a visitor on Sunday.', neighborhood: 'Old Town', preferredTime: 'Sunday',
    status: 'cancelled', createdAt: d(8),
    events: [
      { actorId: 'priya', kind: 'created', note: '', at: d(8) },
      { actorId: 'priya', kind: 'cancelled', note: 'His son is coming to stay instead.', at: d(7) },
    ],
  })

  return { people, requests, counter, me: null, path: '/', notice: null, version: 0 }
}
