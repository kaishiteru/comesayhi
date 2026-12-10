import Link from 'next/link'
import { Suspense } from 'react'
import { respondToOfferAction } from '@/app/actions'
import { SubmitButton } from '@/app/submit-button'
import { Goodwill, KindTag, Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { firstName } from '@/lib/format'
import { goodwillTotal, listOffers, listUpcomingVisits } from '@/lib/visits'

async function Content({ searchParams }: PageParams) {
  const volunteer = await requireRole('volunteer')
  const [{ notice }, offers, visits, goodwill] = await Promise.all([
    searchParams,
    listOffers(volunteer.id),
    listUpcomingVisits(volunteer.id),
    goodwillTotal(volunteer.id),
  ])

  return (
    <div className="container narrow stack-lg">
      <div className="spread">
        <h1>Hello, {firstName(volunteer.fullName)}</h1>
        <Link href="/volunteer/history" aria-label="Your goodwill and visit history">
          <Goodwill total={goodwill} />
        </Link>
      </div>

      <Notice code={notice} />

      {!volunteer.vetted && (
        <p className="card card-sun">
          {volunteer.organizationName ?? 'Your organization'} has not confirmed your screening yet. You
          will start to see visits here once it has.
        </p>
      )}

      {visits.length > 0 && (
        <section>
          <div className="section-head">
            <h2>Your visits</h2>
            <span className="count">{visits.length}</span>
          </div>
          <div className="stack">
            {visits.map((visit) => (
              <Link key={visit.id} href={`/volunteer/visits/${visit.id}`} className="card card-link card-accent stack">
                <div className="spread">
                  <h3>{visit.firstName}</h3>
                  <KindTag kind={visit.kind} />
                </div>
                <p className="muted">
                  {visit.neighborhood}
                  {visit.preferredTime ? ` · ${visit.preferredTime}` : ''}
                </p>
                <p>
                  <strong>{visit.underWay ? 'You are checked in. Tap when you finish.' : 'See the details and check in'}</strong>
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-head">
          <h2>Neighbors asking for a visit</h2>
          <span className="count">{offers.length}</span>
        </div>
        {offers.length === 0 ? (
          <p className="empty">Nobody is waiting on you right now. Thank you for being here.</p>
        ) : (
          <div className="stack">
            {offers.map((offer) => (
              <article key={offer.id} className="card stack">
                <div className="spread">
                  <h3>{offer.firstName}</h3>
                  <KindTag kind={offer.kind} />
                </div>
                <p className="muted">
                  {offer.neighborhood}
                  {offer.preferredTime ? ` · ${offer.preferredTime}` : ''}
                </p>
                <p>{offer.summary}</p>
                <form action={respondToOfferAction} className="row">
                  <input type="hidden" name="offerId" value={offer.id} />
                  <SubmitButton name="answer" value="accept">
                    Yes, I&apos;ll go
                  </SubmitButton>
                  <SubmitButton name="answer" value="decline" className="btn btn-quiet">
                    Not this time
                  </SubmitButton>
                </form>
                <p className="hint">You will see the full name, phone number and address once you say yes.</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function VolunteerPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
