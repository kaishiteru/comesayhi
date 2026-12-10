import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import {
  checkInAction,
  checkOutAction,
  raiseConcernAction,
  releaseVisitAction,
} from '@/app/actions'
import { SubmitButton } from '@/app/submit-button'
import { Goodwill, KindTag, Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { formatDateTime } from '@/lib/format'
import { getVisit, goodwillTotal } from '@/lib/visits'

async function Content({ params, searchParams }: PageParams<{ id: string }>) {
  const volunteer = await requireRole('volunteer')
  const [{ id }, { notice }] = await Promise.all([params, searchParams])
  const visit = await getVisit(volunteer.id, id)
  if (!visit) notFound()
  const { contact } = visit

  return (
    <div className="container narrow stack-lg">
      <div className="stack">
        <Link href="/volunteer" className="back">
          ← Your visits
        </Link>
        <div className="row">
          <h1>{contact ? contact.fullName : visit.firstName}</h1>
          <KindTag kind={visit.kind} />
        </div>
        <Notice code={notice} />
      </div>

      {visit.stage === 'finished' ? (
        <section className="card card-sun stack">
          <h2>Thank you for visiting {visit.firstName}</h2>
          <p>
            Finished {visit.checkedOutAt ? formatDateTime(visit.checkedOutAt) : ''}. The coordinator will
            ring {visit.firstName} to ask how it went.
          </p>
          <div>
            <Goodwill total={await goodwillTotal(volunteer.id)} />
          </div>
          <p className="small muted">
            {visit.firstName}&apos;s contact details are no longer shown now that the visit is over.
          </p>
        </section>
      ) : (
        <>
          <section className="card stack">
            <h2>The visit</h2>
            <p>{visit.summary}</p>
            <dl className="facts">
              <dt>When</dt>
              <dd>{visit.preferredTime || 'To be agreed by phone'}</dd>
              <dt>Phone</dt>
              <dd>{contact?.phone ? <a href={`tel:${contact.phone}`}>{contact.phone}</a> : 'Ask the coordinator'}</dd>
              <dt>Address</dt>
              <dd>{contact?.address || 'None needed for a phone call'}</dd>
              <dt>Neighborhood</dt>
              <dd>{visit.neighborhood}</dd>
              {visit.checkedInAt && (
                <>
                  <dt>You arrived</dt>
                  <dd>{formatDateTime(visit.checkedInAt)}</dd>
                </>
              )}
            </dl>
          </section>

          <section className="card card-accent stack">
            {visit.stage === 'upcoming' ? (
              <>
                <h2>When you get there</h2>
                <form action={checkInAction}>
                  <input type="hidden" name="visitId" value={visit.id} />
                  <SubmitButton className="btn btn-primary btn-block">I&apos;ve arrived</SubmitButton>
                </form>
              </>
            ) : (
              <>
                <h2>When you leave</h2>
                <form action={checkOutAction}>
                  <input type="hidden" name="visitId" value={visit.id} />
                  <SubmitButton className="btn btn-primary btn-block">We&apos;re finished</SubmitButton>
                </form>
              </>
            )}
          </section>

          <section className="card stack">
            <h2>Good to remember</h2>
            <ul className="rules">
              <li>Phone first to say hello and agree a time.</li>
              <li>
                No money, gifts, bank cards or PINs. With groceries, they pay the shop themselves.
              </li>
              <li>Please don&apos;t drive them anywhere in your car.</li>
              <li>If something worries you, tell the coordinator below. In an emergency, call 911.</li>
            </ul>
          </section>
        </>
      )}

      <details>
        <summary>Tell the coordinator about a concern</summary>
        <form action={raiseConcernAction} className="card stack">
          <input type="hidden" name="visitId" value={visit.id} />
          <div className="field">
            <label htmlFor="message">What happened, or what are you worried about?</label>
            <textarea id="message" name="message" required />
            <span className="hint">
              Only the coordinator sees this. If someone is in danger right now, call 911 first.
            </span>
          </div>
          <div>
            <SubmitButton>Send to the coordinator</SubmitButton>
          </div>
        </form>
      </details>

      {visit.stage === 'upcoming' && (
        <details>
          <summary>I can&apos;t make it after all</summary>
          <form action={releaseVisitAction} className="card stack">
            <input type="hidden" name="visitId" value={visit.id} />
            <p>
              That&apos;s all right. The coordinator will find someone else. If you have already arranged a
              time with {visit.firstName}, please ring to let them know.
            </p>
            <div>
              <SubmitButton className="btn btn-danger">Give this visit back</SubmitButton>
            </div>
          </form>
        </details>
      )}
    </div>
  )
}

export default function VisitPage(props: PageParams<{ id: string }>) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
