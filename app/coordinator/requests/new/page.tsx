import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { Loading } from '@/ui/kit'
import { NewRequestView } from '@/ui/views/coordinator'

async function Content({ searchParams }: PageParams) {
  await requireRole('coordinator')
  const { notice } = await searchParams
  return <NewRequestView notice={notice} />
}

export default function NewRequestPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
