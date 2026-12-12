import { Suspense } from 'react'
import type { PageParams } from '@/app/page-params'
import { requireRole } from '@/lib/auth'
import { goodwillTotal, listOffers, listUpcomingVisits } from '@/lib/visits'
import { Loading } from '@/ui/kit'
import { VolunteerHomeView } from '@/ui/views/volunteer'

async function Content({ searchParams }: PageParams) {
  const volunteer = await requireRole('volunteer')
  const [{ notice }, offers, visits, goodwill] = await Promise.all([
    searchParams,
    listOffers(volunteer.id),
    listUpcomingVisits(volunteer.id),
    goodwillTotal(volunteer.id),
  ])
  return (
    <VolunteerHomeView volunteer={volunteer} offers={offers} visits={visits} goodwill={goodwill} notice={notice} />
  )
}

export default function VolunteerPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
