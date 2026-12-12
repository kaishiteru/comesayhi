import { Suspense } from 'react'
import { getCurrentPerson, homeFor, isDemoMode } from '@/lib/auth'
import { listPeople } from '@/lib/people'
import { Loading } from '@/ui/kit'
import { HomeView } from '@/ui/views/home'

async function Content() {
  const demo = isDemoMode()
  const [current, people] = await Promise.all([getCurrentPerson(), demo ? listPeople() : []])
  return (
    <HomeView
      demo={demo}
      people={people}
      current={current}
      currentHome={current ? homeFor(current.role) : null}
    />
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  )
}
