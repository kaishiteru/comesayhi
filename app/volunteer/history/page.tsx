import { Suspense } from 'react'
import { requireRole } from '@/lib/auth'
import { goodwillTotal, listHistory } from '@/lib/visits'
import { Loading } from '@/ui/kit'
import { HistoryView } from '@/ui/views/volunteer'

async function Content() {
  const volunteer = await requireRole('volunteer')
  const [history, goodwill] = await Promise.all([listHistory(volunteer.id), goodwillTotal(volunteer.id)])
  return <HistoryView history={history} goodwill={goodwill} />
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  )
}
