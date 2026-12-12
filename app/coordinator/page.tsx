import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { listOpenConcerns, listRequests } from '@/lib/requests'
import { Loading } from '@/ui/kit'
import { RequestsView } from '@/ui/views/coordinator'

async function Content({ searchParams }: PageParams) {
  const coordinator = await requireRole('coordinator')
  const [{ notice }, requests, concerns] = await Promise.all([
    searchParams,
    listRequests(coordinator.id),
    listOpenConcerns(coordinator.id),
  ])
  return <RequestsView requests={requests} concerns={concerns} notice={notice} now={new Date()} />
}

export default function CoordinatorPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
