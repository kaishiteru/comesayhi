import Link from 'next/link'
import { Suspense } from 'react'
import { createRequestAction } from '@/app/actions'
import { EMPTY_REQUEST, RequestFields } from '@/app/coordinator/request-form'
import { SubmitButton } from '@/app/submit-button'
import { Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'

async function Content({ searchParams }: PageParams) {
  await requireRole('coordinator')
  const { notice } = await searchParams
  return (
    <div className="container narrow stack">
      <Link href="/coordinator" className="back">
        ← All requests
      </Link>
      <h1>Log a phone message</h1>
      <p className="lede">
        Write down what they left on the line. You will confirm the details and take the address when
        you call them back.
      </p>
      <Notice code={notice} />
      <form action={createRequestAction} className="card stack">
        <RequestFields values={EMPTY_REQUEST} showAddress={false} />
        <div className="row">
          <SubmitButton>Log request</SubmitButton>
          <Link href="/coordinator" className="btn btn-quiet">
            Never mind
          </Link>
        </div>
      </form>
    </div>
  )
}

export default function NewRequestPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
