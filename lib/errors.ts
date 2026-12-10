/**
 * A rule of the service was broken (not a bug). The code doubles as the key
 * for the message shown to the person, see lib/notices.ts.
 */
export class DomainError extends Error {
  constructor(public readonly code: DomainErrorCode) {
    super(code)
    this.name = 'DomainError'
  }
}

export type DomainErrorCode =
  | 'not_allowed'
  | 'not_found'
  | 'missing_fields'
  | 'address_required'
  | 'not_ready_to_offer'
  | 'no_volunteers_chosen'
  | 'volunteer_not_eligible'
  | 'already_taken'
  | 'offer_closed'
  | 'wrong_stage'
  | 'already_closed'
