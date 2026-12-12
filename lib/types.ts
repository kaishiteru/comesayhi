export type Role = 'coordinator' | 'volunteer'

export type RequestKind = 'company' | 'walk' | 'groceries' | 'phone_call'

export type RequestSource = 'phone' | 'text' | 'family' | 'partner'

export type RequestStatus =
  | 'new'
  | 'confirmed'
  | 'offered'
  | 'matched'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn'

export const REQUEST_KINDS: RequestKind[] = ['company', 'walk', 'groceries', 'phone_call']

export const KIND_LABELS: Record<RequestKind, string> = {
  company: 'Company at home',
  walk: 'A walk together',
  groceries: 'Help with groceries',
  phone_call: 'A friendly phone call',
}

export const REQUEST_SOURCES: RequestSource[] = ['phone', 'text', 'family', 'partner']

export const SOURCE_LABELS: Record<RequestSource, string> = {
  phone: 'They phoned the line',
  text: 'They texted the line',
  family: 'A relative asked for them',
  partner: 'A partner organization referred them',
}

export const STATUS_LABELS: Record<RequestStatus, string> = {
  new: 'Needs a callback',
  confirmed: 'Ready to offer',
  offered: 'Waiting for a volunteer',
  matched: 'Visit arranged',
  in_progress: 'Visit under way',
  completed: 'Visit finished',
  cancelled: 'Cancelled',
}

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  pending: 'No answer yet',
  accepted: 'Accepted',
  declined: 'Declined',
  withdrawn: 'Taken by someone else',
}

export type Person = {
  id: string
  role: Role
  fullName: string
  phone: string
  organizationName: string | null
  neighborhood: string
  vetted: boolean
  active: boolean
}

/** Name on a request opened by a text, until the coordinator learns who sent it. */
export const UNKNOWN_TEXTER = 'Someone who texted'

/** Phone calls need no address; every in-person kind does. */
export function needsAddress(kind: RequestKind): boolean {
  return kind !== 'phone_call'
}
