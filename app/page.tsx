import Link from 'next/link'
import { Suspense } from 'react'
import { signInAs } from './actions'
import { SubmitButton } from './submit-button'
import { Loading } from './ui'
import { getCurrentPerson, homeFor, isDemoMode } from '@/lib/auth'
import { listPeople } from '@/lib/people'

async function SignIn() {
  const current = await getCurrentPerson()
  if (!isDemoMode()) {
    return (
      <section className="card">
        <h2>Sign-in isn&apos;t set up yet</h2>
        <p className="muted">
          This site is not in demo mode, and real sign-in for coordinators and volunteers has not been
          built.
        </p>
      </section>
    )
  }

  const people = await listPeople()
  const coordinators = people.filter((person) => person.role === 'coordinator')
  const volunteers = people.filter((person) => person.role === 'volunteer')

  return (
    <section className="card card-sun stack" aria-labelledby="demo-heading">
      <div>
        <h2 id="demo-heading">Try the demo</h2>
        <p>
          Everyone here is made up. Pick a person to see the app the way they would.
          {current && (
            <>
              {' '}
              You are currently <strong>{current.fullName}</strong>:{' '}
              <Link href={homeFor(current.role)}>go to your page</Link>.
            </>
          )}
        </p>
      </div>

      <div className="stack">
        <h3>The coordinator</h3>
        <p className="small">Logs phone messages, calls people back and offers visits to volunteers.</p>
        <div className="grid">
          {coordinators.map((person) => (
            <form action={signInAs} key={person.id}>
              <input type="hidden" name="personId" value={person.id} />
              <SubmitButton className="person-button">
                <strong>{person.fullName}</strong>
                <span className="small muted">Coordinator</span>
              </SubmitButton>
            </form>
          ))}
        </div>
      </div>

      <div className="stack">
        <h3>A volunteer</h3>
        <p className="small">
          Sees visits on offer, says yes or no, checks in and out, and collects goodwill.
        </p>
        <div className="grid">
          {volunteers.map((person) => (
            <form action={signInAs} key={person.id}>
              <input type="hidden" name="personId" value={person.id} />
              <SubmitButton className="person-button">
                <strong>{person.fullName}</strong>
                <span className="small muted">
                  {person.organizationName} · {person.neighborhood}
                  {person.vetted ? '' : ' · screening not confirmed yet'}
                </span>
              </SubmitButton>
            </form>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="container stack-lg">
      <section className="hero stack">
        <h1>Neighbors visiting neighbors</h1>
        <p className="lede">
          An older neighbor phones and asks for some company, a walk or a hand with the groceries. A
          screened local volunteer says yes.
        </p>
      </section>

      <ol className="steps">
        <li>
          <h3>They phone the line</h3>
          <p className="muted">No app or computer needed. They leave a name, a number and what they would like.</p>
        </li>
        <li>
          <h3>A coordinator calls back</h3>
          <p className="muted">
            A person confirms the details, then offers the visit to volunteers screened by local
            nonprofits.
          </p>
        </li>
        <li>
          <h3>A volunteer says hi</h3>
          <p className="muted">
            The first to say yes gets the details, makes the visit and earns goodwill when it is done.
          </p>
        </li>
      </ol>

      <Suspense fallback={<Loading />}>
        <SignIn />
      </Suspense>
    </div>
  )
}
