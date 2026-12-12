import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { getRequest, suggestVolunteers } from '@/lib/requests'
import { Loading } from '@/ui/kit'
import { RequestView } from '@/ui/views/request'

async function Content({ params, searchParams }: PageParams<{ id: string }>) {
  const coordinator = await requireRole('coordinator')
  const [{ id }, { notice }] = await Promise.all([params, searchParams])
  const request = await getRequest(coordinator.id, id)
  if (!request) notFound()

  const canOffer = request.status === 'confirmed' || request.status === 'offered'
  const suggestions = canOffer ? await suggestVolunteers(coordinator.id, request.id) : []
  // The key makes the forms start fresh after each save instead of keeping what was typed before.
  return <RequestView key={`${request.status}-${request.events.length}`} request={request} suggestions={suggestions} notice={notice} />
}

export default function RequestPage(props: PageParams<{ id: string }>) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
