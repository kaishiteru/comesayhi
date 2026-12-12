'use client'

import { Alert, Button, Card, Disclosure, Form, Typography } from '@heroui/react'
import { useApp } from '../app-context'
import {
  Facts,
  Field,
  Goodwill,
  Muted,
  Notice,
  Page,
  PageHeader,
  Section,
  SubmitButton,
  TextLink,
  cardTitle,
  useFormat,
} from '../kit'
import { firstName } from '@/lib/format'
import { KIND_LABELS, type Person } from '@/lib/types'
import type { HistoryItem, OfferCard, UpcomingVisit, VisitForVolunteer } from '@/lib/visits'

function where(item: { neighborhood: string; preferredTime: string; kind: keyof typeof KIND_LABELS }) {
  return `${KIND_LABELS[item.kind]} · ${item.neighborhood}${item.preferredTime ? ` · ${item.preferredTime}` : ''}`
}

export function VolunteerHomeView({
  volunteer,
  offers,
  visits,
  goodwill,
  notice,
}: {
  volunteer: Person
  offers: OfferCard[]
  visits: UpcomingVisit[]
  goodwill: number
  notice?: string | string[] | null
}) {
  const { actions } = useApp()
  return (
    <Page narrow>
      <PageHeader
        title={`Hello, ${firstName(volunteer.fullName)}`}
        action={
          <TextLink href="/volunteer/history" plain>
            <Goodwill total={goodwill} />
          </TextLink>
        }
      />

      <Notice code={notice} />

      {!volunteer.vetted && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Your screening has not been confirmed yet</Alert.Title>
            <Alert.Description>
              You will start to see visits here once {volunteer.organizationName ?? 'your organization'}{' '}
              has confirmed it.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {visits.length > 0 && (
        <Section title="Your visits" count={visits.length}>
          {visits.map((visit) => (
            <Card key={visit.id} className="gap-4 p-6 transition-shadow hover:shadow-md">
              <Card.Header className="gap-1">
                <Card.Title className={cardTitle}>
                  <TextLink
                    href={`/volunteer/visits/${visit.id}`}
                    plain
            className="static after:absolute after:inset-0 after:rounded-[inherit]"
                  >
                    {visit.firstName}
                  </TextLink>
                </Card.Title>
                <Card.Description>{where(visit)}</Card.Description>
              </Card.Header>
              <Card.Content>
                <Typography weight="medium" className="text-accent">
                  {visit.underWay ? 'You are checked in. Open when you finish.' : 'See the details and check in'}
                  <span aria-hidden="true"> →</span>
                </Typography>
              </Card.Content>
            </Card>
          ))}
        </Section>
      )}

      <Section title="Neighbors asking for a visit" count={offers.length}>
        {offers.length === 0 ? (
          <Muted>Nobody is waiting on you right now. Thank you for being here.</Muted>
        ) : (
          offers.map((offer) => (
            <Card key={offer.id} className="gap-5 p-6" render={(props) => <article {...props} />}>
              <Card.Header className="gap-1">
                <Card.Title className={cardTitle}>{offer.firstName}</Card.Title>
                <Card.Description>{where(offer)}</Card.Description>
              </Card.Header>
              <Card.Content className="gap-5">
                <Typography className="leading-7">{offer.summary}</Typography>
                <Form action={actions.respondToOffer} className="flex flex-wrap gap-3">
                  <input type="hidden" name="offerId" value={offer.id} />
                  <SubmitButton name="answer" value="accept">
                    Yes, I&apos;ll go
                  </SubmitButton>
                  <SubmitButton name="answer" value="decline" variant="secondary">
                    Not this time
                  </SubmitButton>
                </Form>
                <Muted>You will see the full name, phone number and address once you say yes.</Muted>
              </Card.Content>
            </Card>
          ))
        )}
      </Section>
    </Page>
  )
}

export function VisitView({
  visit,
  goodwill,
  notice,
}: {
  visit: VisitForVolunteer
  goodwill: number
  notice?: string | string[] | null
}) {
  const { actions } = useApp()
  const format = useFormat()
  const { contact } = visit

  return (
    <Page narrow>
      <PageHeader
        back={{ href: '/volunteer', label: 'Your visits' }}
        title={contact ? contact.fullName : visit.firstName}
        description={KIND_LABELS[visit.kind]}
      />

      <Notice code={notice} />

      {visit.stage === 'finished' ? (
        <Card className="gap-4 p-6">
          <Card.Header>
            <Card.Title className={cardTitle}>Thank you for visiting {visit.firstName}</Card.Title>
          </Card.Header>
          <Card.Content className="gap-4">
            <Typography className="leading-7">
              Finished {visit.checkedOutAt ? format.dateTime(visit.checkedOutAt) : ''}. The coordinator
              will ring {visit.firstName} to ask how it went.
            </Typography>
            <Goodwill total={goodwill} />
            <Muted>
              {visit.firstName}&apos;s contact details are no longer shown now that the visit is over.
            </Muted>
          </Card.Content>
        </Card>
      ) : (
        <>
          <Card className="gap-5 p-6">
            <Card.Header className="gap-2">
              <Card.Title className={cardTitle}>The visit</Card.Title>
              <Typography className="leading-7">{visit.summary}</Typography>
            </Card.Header>
            <Card.Content className="gap-6">
              <Facts
                items={[
                  ['When', visit.preferredTime || 'To be agreed by phone'],
                  [
                    'Phone',
                    contact?.phone ? (
                      <TextLink href={`tel:${contact.phone}`}>{contact.phone}</TextLink>
                    ) : (
                      'Ask the coordinator'
                    ),
                  ],
                  ['Address', contact?.address || 'None needed for a phone call'],
                  ['Neighborhood', visit.neighborhood],
                  ...(visit.checkedInAt
                    ? ([['You arrived', format.dateTime(visit.checkedInAt)]] as [string, React.ReactNode][])
                    : []),
                ]}
              />
              <Form action={visit.stage === 'upcoming' ? actions.checkIn : actions.checkOut}>
                <input type="hidden" name="visitId" value={visit.id} />
                <SubmitButton size="lg" fullWidth>
                  {visit.stage === 'upcoming' ? "I've arrived" : "We're finished"}
                </SubmitButton>
              </Form>
              <Muted className="text-center">
                {visit.stage === 'upcoming'
                  ? 'Press this when you get there.'
                  : 'Press this when you leave. Your goodwill is recorded then.'}
              </Muted>
            </Card.Content>
          </Card>

          <Card variant="secondary" className="gap-4 p-6">
            <Card.Header>
              <Card.Title className={cardTitle}>Good to remember</Card.Title>
            </Card.Header>
            <Card.Content>
              <ul className="flex list-disc flex-col gap-2 pl-5 leading-7">
                <li>Phone first to say hello and agree a time.</li>
                <li>No money, gifts, bank cards or PINs. With groceries, they pay the shop themselves.</li>
                <li>Please don&apos;t drive them anywhere in your car.</li>
                <li>If something worries you, tell the coordinator below. In an emergency, call 911.</li>
              </ul>
            </Card.Content>
          </Card>
        </>
      )}

      <div className="flex flex-col gap-4">
        <Disclosure>
          <Disclosure.Heading>
            <Button slot="trigger" variant="tertiary">
              Tell the coordinator about a concern
              <Disclosure.Indicator />
            </Button>
          </Disclosure.Heading>
          <Disclosure.Content>
            <Disclosure.Body className="pt-4">
              <Card className="p-6">
                <Form action={actions.raiseConcern} className="flex flex-col gap-6">
                  <input type="hidden" name="visitId" value={visit.id} />
                  <Field
                    label="What happened, or what are you worried about?"
                    name="message"
                    multiline
                    isRequired
                    description="Only the coordinator sees this. If someone is in danger right now, call 911 first."
                  />
                  <div>
                    <SubmitButton>Send to the coordinator</SubmitButton>
                  </div>
                </Form>
              </Card>
            </Disclosure.Body>
          </Disclosure.Content>
        </Disclosure>

        {visit.stage === 'upcoming' && (
          <Disclosure>
            <Disclosure.Heading>
              <Button slot="trigger" variant="tertiary">
                I can&apos;t make it after all
                <Disclosure.Indicator />
              </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body className="pt-4">
                <Card className="p-6">
                  <Form action={actions.releaseVisit} className="flex flex-col gap-6">
                    <input type="hidden" name="visitId" value={visit.id} />
                    <Typography className="leading-7">
                      That&apos;s all right. The coordinator will find someone else. If you have already
                      arranged a time with {visit.firstName}, please ring to let them know.
                    </Typography>
                    <div>
                      <SubmitButton variant="danger">Give this visit back</SubmitButton>
                    </div>
                  </Form>
                </Card>
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        )}
      </div>
    </Page>
  )
}

export function HistoryView({ history, goodwill }: { history: HistoryItem[]; goodwill: number }) {
  const format = useFormat()
  return (
    <Page narrow>
      <PageHeader
        back={{ href: '/volunteer', label: 'Your visits' }}
        title="Your history"
        description="You earn one goodwill each time you finish a visit. It is a thank-you and a record of what you have done, not something to spend."
      />

      <Goodwill total={goodwill} large />

      <Section title="Finished visits" count={history.length}>
        {history.length === 0 ? (
          <Muted>Your finished visits will be listed here.</Muted>
        ) : (
          <ul className="flex flex-col gap-4">
            {history.map((item) => (
              <li key={item.visitId}>
                <Card className="gap-2 p-6">
                  <Card.Header className="gap-1">
                    <Card.Title className={cardTitle}>{item.firstName}</Card.Title>
                    <Card.Description>
                      {KIND_LABELS[item.kind]} · {item.neighborhood} · {format.date(item.finishedAt)} · +
                      {item.points} goodwill
                    </Card.Description>
                  </Card.Header>
                  {item.comeAgain && (
                    <Card.Content>
                      <Typography weight="medium" className="text-success">
                        {item.firstName} would like you to come again
                      </Typography>
                    </Card.Content>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Page>
  )
}
