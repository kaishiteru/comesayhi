'use client'

import { Button, Card, Form, Separator, Typography } from '@heroui/react'
import { Fragment } from 'react'
import { useApp } from '../app-context'
import { Muted, Page, Section, TextLink, cardTitle } from '../kit'
import type { Person } from '@/lib/types'

const STEPS = [
  {
    title: '1. They phone the line',
    text: 'No app or computer needed. They leave a name, a number and what they would like.',
  },
  {
    title: '2. A coordinator calls back',
    text: 'A person confirms the details, then offers the visit to volunteers screened by local nonprofits.',
  },
  {
    title: '3. A volunteer says hi',
    text: 'The first to say yes gets the details, makes the visit and earns goodwill when it is done.',
  },
]

function PersonList({ people }: { people: Person[] }) {
  const { actions } = useApp()
  return (
    <Card>
      <Card.Content className="gap-0">
        {people.map((person, index) => (
          <Fragment key={person.id}>
            {index > 0 && <Separator />}
            <Form action={actions.signIn} className="flex items-center justify-between gap-4 py-3">
              <input type="hidden" name="personId" value={person.id} />
              <div className="flex min-w-0 flex-col">
                <Typography weight="medium">{person.fullName}</Typography>
                <Muted>
                  {person.role === 'coordinator'
                    ? 'Coordinator'
                    : `${person.organizationName} · ${person.neighborhood}${
                        person.vetted ? '' : ' · screening not confirmed yet'
                      }`}
                </Muted>
              </div>
              <Button type="submit" variant="secondary" aria-label={`Sign in as ${person.fullName}`}>
                Sign in
              </Button>
            </Form>
          </Fragment>
        ))}
      </Card.Content>
    </Card>
  )
}

export function HomeView({
  demo,
  people,
  current,
  currentHome,
}: {
  demo: boolean
  people: Person[]
  current: Person | null
  currentHome: string | null
}) {
  const coordinators = people.filter((person) => person.role === 'coordinator')
  const volunteers = people.filter((person) => person.role === 'volunteer')

  return (
    <Page>
      <header className="flex max-w-2xl flex-col gap-4 pt-6">
        <Typography type="h1">Neighbors visiting neighbors</Typography>
        <Typography color="muted" className="text-lg leading-8">
          An older neighbor phones and asks for some company, a walk or a hand with the groceries. A
          screened local volunteer says yes.
        </Typography>
      </header>

      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.title} className="flex">
            <Card className="flex-1 gap-2 p-6">
              <Card.Header className="gap-2">
                <Card.Title className={cardTitle}>{step.title}</Card.Title>
                <Card.Description className="text-base leading-7">{step.text}</Card.Description>
              </Card.Header>
            </Card>
          </li>
        ))}
      </ol>

      {demo ? (
        <>
          <Section title="Try the demo">
            <Typography className="max-w-2xl leading-7">
              Everyone here is made up. Pick a person to see the app the way they would.
              {current && currentHome && (
                <>
                  {' '}
                  You are currently {current.fullName}: <TextLink href={currentHome}>go to your page</TextLink>.
                </>
              )}
            </Typography>
          </Section>

          <div className="grid items-start gap-x-8 gap-y-10 md:grid-cols-2">
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Typography type="h5" render={({ children, ...props }) => <h3 {...props}>{children}</h3>}>
                  The coordinator
                </Typography>
                <Muted>Logs phone messages, calls people back and offers visits to volunteers.</Muted>
              </div>
              <PersonList people={coordinators} />
            </section>
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Typography type="h5" render={({ children, ...props }) => <h3 {...props}>{children}</h3>}>
                  A volunteer
                </Typography>
                <Muted>Sees visits on offer, says yes or no, checks in and out, and collects goodwill.</Muted>
              </div>
              <PersonList people={volunteers} />
            </section>
          </div>
        </>
      ) : (
        <Section title="Sign-in isn't set up yet">
          <Typography color="muted" className="max-w-2xl leading-7">
            This site is not in demo mode, and real sign-in for coordinators and volunteers has not been
            built.
          </Typography>
        </Section>
      )}
    </Page>
  )
}
