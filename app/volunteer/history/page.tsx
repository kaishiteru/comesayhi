import Link from 'next/link'
import { Suspense } from 'react'
import { Goodwill, KindTag, Loading } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { formatDate } from '@/lib/format'
import { goodwillTotal, listHistory } from '@/lib/visits'

async function Content() {
  const volunteer = await requireRole('volunteer')
  const [history, goodwill] = await Promise.all([
    listHistory(volunteer.id),
    goodwillTotal(volunteer.id),
  ])

  return (
    <div className="container narrow stack-lg">
      <div className="stack">
        <Link href="/volunteer" className="back">
          ← Your visits
        </Link>
        <h1>Your history</h1>
        <div>
          <Goodwill total={goodwill} big />
        </div>
        <p className="muted">
          You earn one goodwill each time you finish a visit. It is a thank-you and a record of what
          you have done, not something to spend.
        </p>
      </div>

      {history.length === 0 ? (
        <p className="empty">Your finished visits will be listed here.</p>
      ) : (
        <ul className="plain-list">
          {history.map((item) => (
            <li key={item.visitId} className="card stack">
              <div className="spread">
                <h3>{item.firstName}</h3>
                <KindTag kind={item.kind} />
              </div>
              <p className="muted">
                {item.neighborhood} · {formatDate(item.finishedAt)} · +{item.points} goodwill
              </p>
              {item.comeAgain && (
                <p>
                  <span className="tag tag-good">{item.firstName} would like you to come again</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  )
}
