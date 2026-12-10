import Link from 'next/link'
import { Suspense } from 'react'
import { KindTag, Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { firstName, hoursSince, timeAgo } from '@/lib/format'
import { listOpenConcerns, listRequests, type RequestListItem } from '@/lib/requests'

const WAITING_HOURS = 24

function waitingLabel(item: RequestListItem, now: Date): string | null {
  if (!['new', 'confirmed', 'offered'].includes(item.status)) return null
  const hours = hoursSince(item.createdAt, now)
  if (hours < WAITING_HOURS) return null
  const days = Math.floor(hours / 24)
  return days >= 2 ? `Waiting ${days} days` : 'Waiting over a day'
}

function RequestCard({ item, now }: { item: RequestListItem; now: Date }) {
  const waiting = waitingLabel(item, now)
  let line: string
  switch (item.status) {
    case 'new':
      line = 'Call back to confirm the details.'
      break
    case 'confirmed':
      line =
        item.declinedOffers > 0
          ? 'Nobody could take it. Offer it to more volunteers.'
          : 'Confirmed. Choose volunteers to offer it to.'
      break
    case 'offered':
      line = `${item.pendingOffers} volunteer${item.pendingOffers === 1 ? '' : 's'} still to answer.`
      break
    case 'matched':
      line = `${item.volunteerName} said yes.`
      break
    case 'in_progress':
      line = `${item.volunteerName} is there now.`
      break
    case 'completed':
      line = item.followedUp
        ? item.comeAgain
          ? `Visited by ${item.volunteerName}. Would like another visit.`
          : `Visited by ${item.volunteerName}.`
        : `Visited by ${item.volunteerName}. Ring ${firstName(item.seniorName)} to ask how it went.`
      break
    default:
      line = 'Cancelled.'
  }
  return (
    <Link href={`/coordinator/requests/${item.id}`} className="card card-link stack">
      <div>
        <KindTag kind={item.kind} />
      </div>
      <h3>{item.seniorName}</h3>
      <p className="muted small">
        {item.neighborhood}
        {item.preferredTime ? ` · ${item.preferredTime}` : ''} · logged {timeAgo(item.createdAt, now)}
      </p>
      <p>{line}</p>
      {(waiting || item.openConcerns > 0) && (
        <div className="row">
          {waiting && <span className="tag tag-warn">{waiting}</span>}
          {item.openConcerns > 0 && <span className="tag tag-bad">Concern raised</span>}
        </div>
      )}
    </Link>
  )
}

function Section({
  title,
  items,
  empty,
  now,
}: {
  title: string
  items: RequestListItem[]
  empty: string
  now: Date
}) {
  return (
    <section>
      <div className="section-head">
        <h2>{title}</h2>
        <span className="count">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <RequestCard key={item.id} item={item} now={now} />
          ))}
        </div>
      )}
    </section>
  )
}

async function Content({ searchParams }: PageParams) {
  const coordinator = await requireRole('coordinator')
  const [{ notice }, requests, concerns] = await Promise.all([
    searchParams,
    listRequests(coordinator.id),
    listOpenConcerns(coordinator.id),
  ])
  const now = new Date()
  const withStatus = (...statuses: string[]) => requests.filter((r) => statuses.includes(r.status))
  const followUp = requests.filter((r) => r.status === 'completed' && !r.followedUp)
  const closed = requests
    .filter((r) => r.status === 'cancelled' || (r.status === 'completed' && r.followedUp))
    .reverse()
    .slice(0, 9)

  return (
    <div className="container stack-lg">
      <div className="spread">
        <div>
          <h1>Requests</h1>
          <p className="lede">Everyone who has asked for a visit, and what each one needs next.</p>
        </div>
        <Link href="/coordinator/requests/new" className="btn btn-primary">
          Log a phone message
        </Link>
      </div>

      <Notice code={notice} />

      {concerns.length > 0 && (
        <section className="card card-bad stack" aria-labelledby="concerns-heading">
          <h2 id="concerns-heading">Concerns to look at</h2>
          <ul className="plain-list">
            {concerns.map((concern) => (
              <li key={concern.id}>
                <Link href={`/coordinator/requests/${concern.requestId}`}>
                  {concern.raisedByName} about {concern.seniorName}
                </Link>
                : “{concern.message}” <span className="muted small">({timeAgo(concern.createdAt, now)})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Section title="Call back" items={withStatus('new')} empty="No messages waiting for a callback." now={now} />
      <Section title="Ready to offer" items={withStatus('confirmed')} empty="Nothing waiting to be offered." now={now} />
      <Section title="Waiting for a volunteer" items={withStatus('offered')} empty="No offers out at the moment." now={now} />
      <Section title="Visits arranged" items={withStatus('matched', 'in_progress')} empty="No visits arranged yet." now={now} />
      <Section title="Follow up" items={followUp} empty="No finished visits waiting for a follow-up call." now={now} />
      <Section title="Recently closed" items={closed} empty="Nothing closed yet." now={now} />
    </div>
  )
}

export default function CoordinatorPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
