import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { listOrganizations, listVolunteers } from '@/lib/people'
import { Loading } from '@/ui/kit'
import { VolunteersView } from '@/ui/views/coordinator'

async function Content({ searchParams }: PageParams) {
  const coordinator = await requireRole('coordinator')
  const [{ notice }, volunteers, organizations] = await Promise.all([
    searchParams,
    listVolunteers(coordinator.id),
    listOrganizations(),
  ])
  return <VolunteersView key={volunteers.length} volunteers={volunteers} organizations={organizations} notice={notice} />
}

export default function VolunteersPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
