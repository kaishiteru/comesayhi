import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import {
  cancelAction,
  followUpAction,
  offerAction,
  resolveConcernAction,
  saveRequestAction,
} from '@/app/actions'
import { RequestFields } from '@/app/coordinator/request-form'
import { SubmitButton } from '@/app/submit-button'
import { KindTag, Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { firstName, formatDateTime } from '@/lib/format'
import {
  getRequest,
  suggestVolunteers,
  type RequestDetail,
  type VolunteerSuggestion,
} from '@/lib/requests'
import { OFFER_STATUS_LABELS, SOURCE_LABELS, STATUS_LABELS, needsAddress } from '@/lib/types'

function eventText(event: RequestDetail['events'][number]): string {
  const who = event.actorName ?? 'Someone'
  switch (event.kind) {
    case 'created':
      return `${who} logged the request`
    case 'confirmed':
      return `${who} called back and confirmed the details`
    case 'updated':
      return `${who} updated the details`
    case 'offered':
      return event.note || 'Offered to volunteers'
    case 'accepted':
      return `${who} said yes`
    case 'declined':
      return `${who} couldn't take it`
    case 'released':
      return `${who} can no longer make it`
    case 'checked_in':
      return `${who} arrived`
    case 'checked_out':
      return `${who} finished the visit`
    case 'follow_up':
      return `Follow-up call. ${event.note}`
    case 'cancelled':
      return event.note ? `Cancelled. ${event.note}` : 'Cancelled'
    case 'concern':
      return `${who} raised a concern`
    case 'concern_resolved':
      return event.note ? `Concern resolved. ${event.note}` : 'Concern resolved'
    default:
      return event.kind
  }
}

function OfferForm({
  requestId,
  suggestions,
  again,
}: {
  requestId: string
  suggestions: VolunteerSuggestion[]
  again: boolean
}) {
  if (suggestions.length === 0) {
    return (
      <p className="muted">
        Every screened, active volunteer has already been asked. Add more on the{' '}
        <Link href="/coordinator/volunteers">volunteers page</Link>.
      </p>
    )
  }
  return (
    <form action={offerAction} className="stack">
      <input type="hidden" name="requestId" value={requestId} />
      <fieldset>
        <legend>{again ? 'Offer to more volunteers' : 'Who should be offered this visit?'}</legend>
        <div className="choices">
          {suggestions.map((volunteer) => (
            <label key={volunteer.id} className="choice">
              <input
                type="checkbox"
                name="volunteerId"
                value={volunteer.id}
                defaultChecked={!again && volunteer.nearby}
              />
              <span>
                <strong>{volunteer.fullName}</strong>
                <br />
                <span className="small muted">
                  {volunteer.organizationName} · {volunteer.neighborhood}
                  {volunteer.nearby ? ' (same neighborhood)' : ''} ·{' '}
                  {volunteer.recentVisits === 0
                    ? 'no visits this month'
                    : `${volunteer.recentVisits} visit${volunteer.recentVisits === 1 ? '' : 's'} this month`}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="hint">
        Only volunteers whose organization has confirmed their screening appear here. The first to say
        yes gets the visit.
      </p>
      <div>
        <SubmitButton>Offer the visit</SubmitButton>
      </div>
    </form>
  )
}

function NextStep({
  request,
  suggestions,
}: {
  request: RequestDetail
  suggestions: VolunteerSuggestion[]
}) {
  const name = firstName(request.seniorName)
  const { visit } = request

  switch (request.status) {
    case 'new':
      return (
        <section className="card card-accent stack">
          <h2>Next: call {name} back</h2>
          <p>
            Ring <a href={`tel:${request.seniorPhone}`}>{request.seniorPhone}</a>. Check they asked for
            this, agree what would suit them
            {needsAddress(request.kind) ? ', and take their address' : ''}. Then fill in the details
            below and choose “Save and mark confirmed”.
          </p>
        </section>
      )
    case 'confirmed':
      return (
        <section className="card card-accent stack">
          <h2>Next: offer it to volunteers</h2>
          <OfferForm requestId={request.id} suggestions={suggestions} again={request.offers.length > 0} />
        </section>
      )
    case 'offered':
      return (
        <section className="card card-accent stack">
          <h2>Waiting for a volunteer to say yes</h2>
          <p className="muted">You will see it here as soon as someone accepts.</p>
          <details>
            <summary>Offer to more volunteers</summary>
            <OfferForm requestId={request.id} suggestions={suggestions} again />
          </details>
        </section>
      )
    case 'matched':
    case 'in_progress':
      return (
        <section className="card card-accent stack">
          <h2>
            {request.status === 'matched'
              ? `${visit?.volunteerName} is going to visit`
              : `${visit?.volunteerName} is there now`}
          </h2>
          <dl className="facts">
            <dt>Volunteer</dt>
            <dd>
              {visit?.volunteerName}
              {visit?.volunteerPhone ? (
                <>
                  {' · '}
                  <a href={`tel:${visit.volunteerPhone}`}>{visit.volunteerPhone}</a>
                </>
              ) : null}
            </dd>
            {visit?.checkedInAt && (
              <>
                <dt>Arrived</dt>
                <dd>{formatDateTime(visit.checkedInAt)}</dd>
              </>
            )}
          </dl>
          {request.status === 'matched' && (
            <p className="muted">
              Let {name} know who is coming. The volunteer will phone to agree a time.
            </p>
          )}
        </section>
      )
    case 'completed':
      if (visit && !visit.followedUpAt) {
        return (
          <section className="card card-accent stack">
            <h2>Next: ring {name} to ask how it went</h2>
            <p>
              {visit.volunteerName} finished the visit
              {visit.checkedOutAt ? ` on ${formatDateTime(visit.checkedOutAt)}` : ''}. Call{' '}
              <a href={`tel:${request.seniorPhone}`}>{request.seniorPhone}</a>.
            </p>
            <form action={followUpAction} className="stack">
              <input type="hidden" name="requestId" value={request.id} />
              <fieldset>
                <legend>Would they like {firstName(visit.volunteerName)} to come again?</legend>
                <div className="choices">
                  <label className="choice">
                    <input type="radio" name="comeAgain" value="yes" required />
                    <span>Yes, they would like another visit</span>
                  </label>
                  <label className="choice">
                    <input type="radio" name="comeAgain" value="no" required />
                    <span>Not for now</span>
                  </label>
                </div>
              </fieldset>
              <div className="field">
                <label htmlFor="note">Anything they said</label>
                <textarea id="note" name="note" />
              </div>
              <div>
                <SubmitButton>Save follow-up</SubmitButton>
              </div>
            </form>
          </section>
        )
      }
      return (
        <section className="card stack">
          <h2>Visit finished</h2>
          <dl className="facts">
            <dt>Volunteer</dt>
            <dd>{visit?.volunteerName}</dd>
            {visit?.checkedOutAt && (
              <>
                <dt>Finished</dt>
                <dd>{formatDateTime(visit.checkedOutAt)}</dd>
              </>
            )}
            <dt>Come again?</dt>
            <dd>{visit?.comeAgain ? 'Yes' : 'Not for now'}</dd>
            {visit?.followUpNote && (
              <>
                <dt>They said</dt>
                <dd>{visit.followUpNote}</dd>
              </>
            )}
          </dl>
        </section>
      )
    default:
      return null
  }
}

async function Content({ params, searchParams }: PageParams<{ id: string }>) {
  const coordinator = await requireRole('coordinator')
  const [{ id }, { notice }] = await Promise.all([params, searchParams])
  const request = await getRequest(coordinator.id, id)
  if (!request) notFound()

  const canOffer = request.status === 'confirmed' || request.status === 'offered'
  const suggestions = canOffer ? await suggestVolunteers(coordinator.id, request.id) : []
  const closed = request.status === 'completed' || request.status === 'cancelled'
  const openConcerns = request.concerns.filter((concern) => !concern.resolvedAt)
  const pastConcerns = request.concerns.filter((concern) => concern.resolvedAt)

  return (
    <div className="container stack-lg">
      <div className="stack">
        <Link href="/coordinator" className="back">
          ← All requests
        </Link>
        <div className="row">
          <h1>{request.seniorName}</h1>
          <KindTag kind={request.kind} />
          <span className={`tag ${request.status === 'cancelled' ? 'tag-bad' : 'tag-plain'}`}>
            {STATUS_LABELS[request.status]}
          </span>
        </div>
        <Notice code={notice} />
      </div>

      {openConcerns.map((concern) => (
        <section key={concern.id} className="card card-bad stack">
          <h2>Concern from {concern.raisedByName}</h2>
          <p>“{concern.message}”</p>
          <p className="small muted">{formatDateTime(concern.createdAt)}</p>
          <form action={resolveConcernAction} className="stack">
            <input type="hidden" name="concernId" value={concern.id} />
            <div className="field">
              <label htmlFor={`resolve-${concern.id}`}>What was done about it</label>
              <textarea id={`resolve-${concern.id}`} name="note" required />
            </div>
            <div>
              <SubmitButton>Mark as resolved</SubmitButton>
            </div>
          </form>
        </section>
      ))}

      <div className="two-col">
        <div className="stack-lg">
          <NextStep request={request} suggestions={suggestions} />

          {closed ? (
            <section className="card stack">
              <h2>Details</h2>
              <dl className="facts">
                <dt>Phone</dt>
                <dd>{request.seniorPhone}</dd>
                <dt>Neighborhood</dt>
                <dd>{request.neighborhood}</dd>
                {request.address && (
                  <>
                    <dt>Address</dt>
                    <dd>{request.address}</dd>
                  </>
                )}
                <dt>When</dt>
                <dd>{request.preferredTime || 'Not said'}</dd>
                <dt>For volunteers</dt>
                <dd>{request.summary}</dd>
                {request.privateNotes && (
                  <>
                    <dt>Private notes</dt>
                    <dd>{request.privateNotes}</dd>
                  </>
                )}
                <dt>Source</dt>
                <dd>{SOURCE_LABELS[request.source]}</dd>
              </dl>
            </section>
          ) : (
            <section className="card stack">
              <h2>Details</h2>
              <form action={saveRequestAction} className="stack">
                <input type="hidden" name="requestId" value={request.id} />
                <RequestFields values={request} showAddress />
                <div className="row">
                  {request.status === 'new' ? (
                    <>
                      <SubmitButton name="intent" value="confirm">
                        Save and mark confirmed
                      </SubmitButton>
                      <SubmitButton name="intent" value="save" className="btn btn-quiet">
                        Save without confirming
                      </SubmitButton>
                    </>
                  ) : (
                    <SubmitButton name="intent" value="save">
                      Save changes
                    </SubmitButton>
                  )}
                </div>
              </form>
            </section>
          )}

          {!closed && request.status !== 'in_progress' && (
            <details>
              <summary>Cancel this request</summary>
              <form action={cancelAction} className="card stack">
                <input type="hidden" name="requestId" value={request.id} />
                <div className="field">
                  <label htmlFor="reason">Why is it being cancelled?</label>
                  <input id="reason" name="reason" type="text" />
                </div>
                {request.visit && (
                  <p className="hint">
                    {request.visit.volunteerName} has already said yes. Phone them so they know not to
                    go.
                  </p>
                )}
                <div>
                  <SubmitButton className="btn btn-danger">Cancel request</SubmitButton>
                </div>
              </form>
            </details>
          )}
        </div>

        <aside className="stack-lg">
          {request.offers.length > 0 && (
            <section className="card stack">
              <h2>Volunteers asked</h2>
              <ul className="plain-list">
                {request.offers.map((offer) => (
                  <li key={offer.id} className="spread">
                    <span>{offer.volunteerName}</span>
                    <span
                      className={`tag ${
                        offer.status === 'accepted'
                          ? 'tag-good'
                          : offer.status === 'pending'
                            ? 'tag-warn'
                            : 'tag-plain'
                      }`}
                    >
                      {OFFER_STATUS_LABELS[offer.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card stack">
            <h2>History</h2>
            <ol className="timeline">
              {request.events.map((event) => (
                <li key={event.id}>
                  <p>{eventText(event)}</p>
                  <p className="small muted">{formatDateTime(event.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>

          {pastConcerns.length > 0 && (
            <section className="card stack">
              <h2>Resolved concerns</h2>
              <ul className="plain-list">
                {pastConcerns.map((concern) => (
                  <li key={concern.id}>
                    <p>
                      {concern.raisedByName}: “{concern.message}”
                    </p>
                    <p className="small muted">Resolved: {concern.resolutionNote || 'no note'}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}

export default function RequestPage(props: PageParams<{ id: string }>) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
