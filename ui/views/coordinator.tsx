'use client'

import {
  Alert,
  Card,
  Checkbox,
  Chip,
  Description,
  Form,
  Label,
  Table,
  Typography,
} from '@heroui/react'
import { useApp } from '../app-context'
import {
  ButtonLink,
  Field,
  Muted,
  Notice,
  Page,
  PageHeader,
  Section,
  SelectField,
  SubmitButton,
  TextLink,
  cardTitle,
  useFormat,
} from '../kit'
import { RequestFields, EMPTY_REQUEST } from './request-fields'
import { firstName, hoursSince, timeAgo } from '@/lib/format'
import type { Organization, VolunteerSummary } from '@/lib/people'
import type { OpenConcern, RequestListItem } from '@/lib/requests'
import { KIND_LABELS } from '@/lib/types'

const WAITING_HOURS = 24

function waitingLabel(item: RequestListItem, now: Date): string | null {
  if (!['new', 'confirmed', 'offered'].includes(item.status)) return null
  const hours = hoursSince(item.createdAt, now)
  if (hours < WAITING_HOURS) return null
  const days = Math.floor(hours / 24)
  return days >= 2 ? `Waiting ${days} days` : 'Waiting over a day'
}

function nextStepLine(item: RequestListItem): string {
  switch (item.status) {
    case 'new':
      return item.source === 'text'
        ? 'Texted the line. Call back to confirm the details.'
        : 'Call back to confirm the details.'
    case 'confirmed':
      return item.declinedOffers > 0
        ? 'Nobody could take it. Offer it to more volunteers.'
        : 'Confirmed. Choose volunteers to offer it to.'
    case 'offered':
      return `${item.pendingOffers} volunteer${item.pendingOffers === 1 ? '' : 's'} still to answer.`
    case 'matched':
      return `${item.volunteerName} said yes.`
    case 'in_progress':
      return `${item.volunteerName} is there now.`
    case 'completed':
      if (!item.followedUp) {
        return `Visited by ${item.volunteerName}. Ring ${firstName(item.seniorName)} to ask how it went.`
      }
      return item.comeAgain
        ? `Visited by ${item.volunteerName}. Would like another visit.`
        : `Visited by ${item.volunteerName}.`
    default:
      return 'Cancelled.'
  }
}

function RequestCard({ item, now }: { item: RequestListItem; now: Date }) {
  const waiting = waitingLabel(item, now)
  return (
    <Card className="gap-4 p-5 transition-shadow hover:shadow-md">
      <Card.Header className="gap-1">
        <Card.Title className={cardTitle}>
          {/* The link is stretched over the whole card, so the card is one large target. */}
          <TextLink
            href={`/coordinator/requests/${item.id}`}
            plain
            className="static after:absolute after:inset-0 after:rounded-[inherit]"
          >
            {item.seniorName}
          </TextLink>
        </Card.Title>
        <Card.Description>
          {[KIND_LABELS[item.kind], item.neighborhood].filter(Boolean).join(' · ')}
        </Card.Description>
      </Card.Header>
      <Card.Content className="gap-1">
        <Typography className="leading-6">{nextStepLine(item)}</Typography>
        <Muted>
          {item.preferredTime ? `${item.preferredTime} · ` : ''}Logged {timeAgo(item.createdAt, now)}
        </Muted>
      </Card.Content>
      {(waiting || item.openConcerns > 0) && (
        <Card.Footer className="flex-wrap gap-2">
          {waiting && (
            <Chip color="warning" variant="soft">
              {waiting}
            </Chip>
          )}
          {item.openConcerns > 0 && (
            <Chip color="danger" variant="soft">
              Concern raised
            </Chip>
          )}
        </Card.Footer>
      )}
    </Card>
  )
}

function RequestSection({
  title,
  items,
  empty,
  now,
}: {
  title: string
  items: RequestListItem[]
  empty: string
  now: Date
}) {
  return (
    <Section title={title} count={items.length}>
      {items.length === 0 ? (
        <Muted>{empty}</Muted>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <RequestCard key={item.id} item={item} now={now} />
          ))}
        </div>
      )}
    </Section>
  )
}

export function RequestsView({
  requests,
  concerns,
  notice,
  now,
}: {
  requests: RequestListItem[]
  concerns: OpenConcern[]
  notice?: string | string[] | null
  now: Date
}) {
  const withStatus = (...statuses: string[]) => requests.filter((r) => statuses.includes(r.status))
  const followUp = requests.filter((r) => r.status === 'completed' && !r.followedUp)
  const closed = requests
    .filter((r) => r.status === 'cancelled' || (r.status === 'completed' && r.followedUp))
    .reverse()
    .slice(0, 9)

  return (
    <Page>
      <PageHeader
        title="Requests"
        description="Everyone who has asked for a visit, and what each one needs next."
        action={<ButtonLink href="/coordinator/requests/new">Log a phone message</ButtonLink>}
      />

      <Notice code={notice} />

      {concerns.length > 0 && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Concerns to look at</Alert.Title>
            <Alert.Description>
              <ul className="mt-2 flex flex-col gap-2">
                {concerns.map((concern) => (
                  <li key={concern.id} className="text-foreground">
                    <TextLink href={`/coordinator/requests/${concern.requestId}`}>
                      {concern.raisedByName} about {concern.seniorName}
                    </TextLink>
                    : “{concern.message}” ({timeAgo(concern.createdAt, now)})
                  </li>
                ))}
              </ul>
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <RequestSection title="Call back" items={withStatus('new')} empty="No messages waiting for a callback." now={now} />
      <RequestSection title="Ready to offer" items={withStatus('confirmed')} empty="Nothing waiting to be offered." now={now} />
      <RequestSection title="Waiting for a volunteer" items={withStatus('offered')} empty="No offers out at the moment." now={now} />
      <RequestSection title="Visits arranged" items={withStatus('matched', 'in_progress')} empty="No visits arranged yet." now={now} />
      <RequestSection title="Follow up" items={followUp} empty="No finished visits waiting for a follow-up call." now={now} />
      <RequestSection title="Recently closed" items={closed} empty="Nothing closed yet." now={now} />
    </Page>
  )
}

export function NewRequestView({ notice }: { notice?: string | string[] | null }) {
  const { actions } = useApp()
  return (
    <Page narrow>
      <PageHeader
        back={{ href: '/coordinator', label: 'All requests' }}
        title="Log a phone message"
        description="Write down what they left on the line. You will confirm the details and take the address when you call them back."
      />
      <Notice code={notice} />
      <Card className="p-6">
        <Form action={actions.createRequest} className="flex flex-col gap-8">
          <RequestFields values={EMPTY_REQUEST} showAddress={false} />
          <div className="flex flex-wrap gap-3">
            <SubmitButton>Log request</SubmitButton>
            <ButtonLink href="/coordinator" variant="tertiary">
              Never mind
            </ButtonLink>
          </div>
        </Form>
      </Card>
    </Page>
  )
}

function screeningText(volunteer: VolunteerSummary, formatDate: (date: Date) => string): string {
  if (!volunteer.active) return 'Taking a break'
  if (volunteer.vettingConfirmedOn) return `Confirmed ${formatDate(volunteer.vettingConfirmedOn)}`
  return 'Not confirmed yet'
}

export function VolunteersView({
  volunteers,
  organizations,
  notice,
}: {
  volunteers: VolunteerSummary[]
  organizations: Organization[]
  notice?: string | string[] | null
}) {
  const { actions } = useApp()
  const format = useFormat()
  return (
    <Page>
      <PageHeader
        title="Volunteers"
        description="Volunteers come from partner organizations, which screen them. Nobody is offered a visit until their organization has confirmed that screening."
      />

      <Notice code={notice} />

      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Volunteers" className="min-w-[640px]">
            <Table.Header>
              <Table.Column isRowHeader>Name</Table.Column>
              <Table.Column>Organization</Table.Column>
              <Table.Column>Neighborhood</Table.Column>
              <Table.Column>Screening</Table.Column>
              <Table.Column className="text-end">Visits</Table.Column>
              <Table.Column className="text-end">Goodwill</Table.Column>
            </Table.Header>
            <Table.Body>
              {volunteers.map((volunteer) => (
                <Table.Row key={volunteer.id} id={volunteer.id}>
                  <Table.Cell>
                    <div className="flex flex-col">
                      <span className="font-medium">{volunteer.fullName}</span>
                      <span className="text-sm text-muted">{volunteer.phone}</span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>{volunteer.organizationName}</Table.Cell>
                  <Table.Cell>{volunteer.neighborhood}</Table.Cell>
                  <Table.Cell>
                    {volunteer.active && !volunteer.vettingConfirmedOn ? (
                      <Chip color="warning" variant="soft">
                        Not confirmed yet
                      </Chip>
                    ) : (
                      screeningText(volunteer, format.date)
                    )}
                  </Table.Cell>
                  <Table.Cell className="text-end tabular-nums">{volunteer.visitsCompleted}</Table.Cell>
                  <Table.Cell className="text-end tabular-nums">{volunteer.goodwill}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>

      <Section title="Add a volunteer">
        <Card className="max-w-2xl p-6">
          <Form action={actions.addVolunteer} className="flex flex-col gap-8">
            <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
              <Field label="Full name" name="fullName" isRequired />
              <Field label="Phone number" name="phone" type="tel" />
              <SelectField
                label="Partner organization"
                name="organizationId"
                defaultValue={organizations[0]?.id ?? ''}
                options={organizations.map((organization) => ({
                  id: organization.id,
                  label: organization.name,
                }))}
              />
              <Field label="Neighborhood" name="neighborhood" isRequired />
              <Checkbox name="vettingConfirmed" value="yes" variant="secondary" className="sm:col-span-2">
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <Label>Their organization has confirmed their screening</Label>
                </Checkbox.Content>
                <Description>
                  Leave this unticked until you have it from the organization. They can&apos;t be offered
                  visits without it.
                </Description>
              </Checkbox>
            </div>
            <div>
              <SubmitButton>Add volunteer</SubmitButton>
            </div>
          </Form>
        </Card>
      </Section>
    </Page>
  )
}
