import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { getVisit, goodwillTotal } from '@/lib/visits'
import { Loading } from '@/ui/kit'
import { VisitView } from '@/ui/views/volunteer'

async function Content({ params, searchParams }: PageParams<{ id: string }>) {
  const volunteer = await requireRole('volunteer')
  const [{ id }, { notice }] = await Promise.all([params, searchParams])
  const [visit, goodwill] = await Promise.all([getVisit(volunteer.id, id), goodwillTotal(volunteer.id)])
  if (!visit) notFound()
  return <VisitView key={visit.stage} visit={visit} goodwill={goodwill} notice={notice} />
}

export default function VisitPage(props: PageParams<{ id: string }>) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
