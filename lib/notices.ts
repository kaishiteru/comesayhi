import type { DomainErrorCode } from './errors'

type Notice = { tone: 'good' | 'bad'; text: string }

const ERRORS: Record<DomainErrorCode, string> = {
  not_allowed: "You don't have access to that.",
  not_found: "We couldn't find that. It may have been cancelled.",
  missing_fields: 'Please fill in the name, phone number, neighborhood and what they would like.',
  address_required: 'Add the address from your callback before marking this confirmed.',
  not_ready_to_offer: 'This request needs a callback before it can be offered.',
  no_volunteers_chosen: 'Choose at least one volunteer to offer this to.',
  volunteer_not_eligible: 'Only active volunteers whose screening is confirmed can be offered visits.',
  already_taken: 'Another volunteer has already said yes to that one. Thank you for offering.',
  offer_closed: 'That request is no longer open.',
  wrong_stage: "That step isn't available right now. The page has been refreshed.",
  already_closed: 'This request is already closed.',
}

const SUCCESSES = {
  request_logged: 'Request logged. Next step: call them back.',
  request_saved: 'Changes saved.',
  request_confirmed: 'Confirmed. You can offer it to volunteers now.',
  offers_sent: 'Offered. Volunteers will see it on their page.',
  request_cancelled: 'Request cancelled.',
  follow_up_saved: 'Follow-up saved.',
  concern_resolved: 'Concern marked as resolved.',
  volunteer_added: 'Volunteer added.',
  accepted: "Thank you! It's yours. The details are below.",
  declined: "No problem. We'll ask someone else.",
  checked_in: 'Checked in. Enjoy the visit.',
  checked_out: 'Visit finished. Thank you, your goodwill has been recorded.',
  released: "Thanks for letting us know. We'll find someone else.",
  concern_sent: 'Thank you. The coordinator has been told and will follow up.',
} as const

export type SuccessCode = keyof typeof SUCCESSES

/** Notices travel in the URL as codes, so page text never comes from the URL itself. */
export function lookUpNotice(code: string | string[] | undefined): Notice | null {
  if (typeof code !== 'string') return null
  if (code in SUCCESSES) return { tone: 'good', text: SUCCESSES[code as SuccessCode] }
  if (code in ERRORS) return { tone: 'bad', text: ERRORS[code as DomainErrorCode] }
  return null
}
