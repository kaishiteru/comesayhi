'use client'

import {
  Alert,
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
  Description,
  Disclosure,
  Form,
  Label,
  Radio,
  RadioGroup,
  Typography,
} from '@heroui/react'
import { useApp } from '../app-context'
import {
  Facts,
  Field,
  Muted,
  Notice,
  Page,
  PageHeader,
  SubmitButton,
  TextLink,
  cardTitle,
  useFormat,
} from '../kit'
import { RequestFields } from './request-fields'
import { firstName } from '@/lib/format'
import type { RequestDetail, VolunteerSuggestion } from '@/lib/requests'
import {
  KIND_LABELS,
  OFFER_STATUS_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
  UNKNOWN_TEXTER,
  needsAddress,
} from '@/lib/types'

function eventText(event: RequestDetail['events'][number]): string {
  const who = event.actorName ?? 'Someone'
  switch (event.kind) {
    case 'texted':
      return 'They texted the line'
    case 'texted_again':
      return 'They sent another text'
    case 'created':
      return `${who} logged the request`
    case 'confirmed':
      return `${who} called back and confirmed the details`
    case 'updated':
      return `${who} updated the details`
    case 'offered':
      return event.note || 'Offered to volunteers'
    case 'accepted':
      return `${who} said yes`
    case 'declined':
      return `${who} couldn't take it`
    case 'released':
      return `${who} can no longer make it`
    case 'checked_in':
      return `${who} arrived`
    case 'checked_out':
      return `${who} finished the visit`
    case 'follow_up':
      return `Follow-up call. ${event.note}`
    case 'cancelled':
      return event.note ? `Cancelled. ${event.note}` : 'Cancelled'
    case 'concern':
      return `${who} raised a concern`
    case 'concern_resolved':
      return event.note ? `Concern resolved. ${event.note}` : 'Concern resolved'
    default:
      return event.kind
  }
}

/** A page section in a card: title, then content, with even 24px padding. */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5 p-6">
      <Card.Header>
        <Card.Title className={cardTitle}>{title}</Card.Title>
      </Card.Header>
      <Card.Content className="gap-5">{children}</Card.Content>
    </Card>
  )
}

function PhoneLink({ phone }: { phone: string }) {
  return <TextLink href={`tel:${phone}`}>{phone}</TextLink>
}

function OfferForm({
  requestId,
  suggestions,
  again,
}: {
  requestId: string
  suggestions: VolunteerSuggestion[]
  again: boolean
}) {
  const { actions } = useApp()
  if (suggestions.length === 0) {
    return (
      <Typography color="muted">
        Every screened, active volunteer has already been asked. Add more on the{' '}
        <TextLink href="/coordinator/volunteers">volunteers page</TextLink>.
      </Typography>
    )
  }
  return (
    <Form action={actions.offer} className="flex flex-col gap-6">
      <input type="hidden" name="requestId" value={requestId} />
      <CheckboxGroup
        name="volunteerId"
        variant="secondary"
        defaultValue={again ? [] : suggestions.filter((v) => v.nearby).map((v) => v.id)}
        className="gap-4"
      >
        <Label>{again ? 'Offer to more volunteers' : 'Who should be offered this visit?'}</Label>
        <Description>
          Only volunteers whose organization has confirmed their screening appear here. The first to say
          yes gets the visit.
        </Description>
        {suggestions.map((volunteer) => (
          <Checkbox key={volunteer.id} value={volunteer.id}>
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              {volunteer.fullName}
            </Checkbox.Content>
            <Description>
              {volunteer.organizationName} · {volunteer.neighborhood}
              {volunteer.nearby ? ' (same neighborhood)' : ''} ·{' '}
              {volunteer.recentVisits === 0
                ? 'no visits this month'
                : `${volunteer.recentVisits} visit${volunteer.recentVisits === 1 ? '' : 's'} this month`}
            </Description>
          </Checkbox>
        ))}
      </CheckboxGroup>
      <div>
        <SubmitButton>Offer the visit</SubmitButton>
      </div>
    </Form>
  )
}

function NextStep({
  request,
  suggestions,
}: {
  request: RequestDetail
  suggestions: VolunteerSuggestion[]
}) {
  const { actions } = useApp()
  const format = useFormat()
  const unknown = request.seniorName === UNKNOWN_TEXTER
  const name = unknown ? 'them' : firstName(request.seniorName)
  const { visit } = request

  switch (request.status) {
    case 'new':
      return (
        <Panel title={`Next: call ${name} back`}>
          <Typography className="leading-7">
            Ring <PhoneLink phone={request.seniorPhone} />.{' '}
            {unknown
              ? 'They texted, so ask their name and what they would like, agree what would suit them'
              : 'Check they asked for this, agree what would suit them'}
            {needsAddress(request.kind) ? ', and take their address' : ''}. Then fill in the details
            below and choose “Save and mark confirmed”.
          </Typography>
        </Panel>
      )
    case 'confirmed':
      return (
        <Panel title="Next: offer it to volunteers">
          <OfferForm requestId={request.id} suggestions={suggestions} again={request.offers.length > 0} />
        </Panel>
      )
    case 'offered':
      return (
        <Panel title="Waiting for a volunteer to say yes">
          <Typography color="muted">You will see it here as soon as someone accepts.</Typography>
          <Disclosure>
            <Disclosure.Heading>
              <Button slot="trigger" variant="secondary">
                Offer to more volunteers
                <Disclosure.Indicator />
              </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body className="pt-6">
                <OfferForm requestId={request.id} suggestions={suggestions} again />
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        </Panel>
      )
    case 'matched':
    case 'in_progress':
      return (
        <Panel
          title={
            request.status === 'matched'
              ? `${visit?.volunteerName} is going to visit`
              : `${visit?.volunteerName} is there now`
          }
        >
          <Facts
            items={[
              [
                'Volunteer',
                <>
                  {visit?.volunteerName}
                  {visit?.volunteerPhone ? (
                    <>
                      {' · '}
                      <PhoneLink phone={visit.volunteerPhone} />
                    </>
                  ) : null}
                </>,
              ],
              ...(visit?.checkedInAt
                ? ([['Arrived', format.dateTime(visit.checkedInAt)]] as [string, React.ReactNode][])
                : []),
            ]}
          />
          {request.status === 'matched' && (
            <Typography color="muted">
              Let {name} know who is coming. The volunteer will phone to agree a time.
            </Typography>
          )}
        </Panel>
      )
    case 'completed':
      if (visit && !visit.followedUpAt) {
        return (
          <Panel title={`Next: ring ${name} to ask how it went`}>
            <Typography className="leading-7">
              {visit.volunteerName} finished the visit
              {visit.checkedOutAt ? ` on ${format.dateTime(visit.checkedOutAt)}` : ''}. Call{' '}
              <PhoneLink phone={request.seniorPhone} />.
            </Typography>
            <Form action={actions.followUp} className="flex flex-col gap-6">
              <input type="hidden" name="requestId" value={request.id} />
              <RadioGroup name="comeAgain" isRequired variant="secondary">
                <Label>Would they like {firstName(visit.volunteerName)} to come again?</Label>
                <Radio value="yes">
                  <Radio.Content>
                    <Radio.Control>
                      <Radio.Indicator />
                    </Radio.Control>
                    Yes, they would like another visit
                  </Radio.Content>
                </Radio>
                <Radio value="no">
                  <Radio.Content>
                    <Radio.Control>
                      <Radio.Indicator />
                    </Radio.Control>
                    Not for now
                  </Radio.Content>
                </Radio>
              </RadioGroup>
              <Field label="Anything they said" name="note" multiline />
              <div>
                <SubmitButton>Save follow-up</SubmitButton>
              </div>
            </Form>
          </Panel>
        )
      }
      return (
        <Panel title="Visit finished">
          <Facts
            items={[
              ['Volunteer', visit?.volunteerName],
              ...(visit?.checkedOutAt
                ? ([['Finished', format.dateTime(visit.checkedOutAt)]] as [string, React.ReactNode][])
                : []),
              ['Come again?', visit?.comeAgain ? 'Yes' : 'Not for now'],
              ...(visit?.followUpNote
                ? ([['They said', visit.followUpNote]] as [string, React.ReactNode][])
                : []),
            ]}
          />
        </Panel>
      )
    default:
      return null
  }
}

export function RequestView({
  request,
  suggestions,
  notice,
}: {
  request: RequestDetail
  suggestions: VolunteerSuggestion[]
  notice?: string | string[] | null
}) {
  const { actions } = useApp()
  const format = useFormat()
  const closed = request.status === 'completed' || request.status === 'cancelled'
  const openConcerns = request.concerns.filter((concern) => !concern.resolvedAt)
  const pastConcerns = request.concerns.filter((concern) => concern.resolvedAt)

  return (
    <Page>
      <PageHeader
        back={{ href: '/coordinator', label: 'All requests' }}
        title={request.seniorName}
        description={`${KIND_LABELS[request.kind]} · ${STATUS_LABELS[request.status]}`}
      />

      <Notice code={notice} />

      {openConcerns.map((concern) => (
        <Alert key={concern.id} status="danger">
          <Alert.Indicator />
          <Alert.Content className="gap-4">
            <div className="flex flex-col gap-1">
              <Alert.Title>Concern from {concern.raisedByName}</Alert.Title>
              <Alert.Description className="text-foreground">
                “{concern.message}” ({format.dateTime(concern.createdAt)})
              </Alert.Description>
            </div>
            <Form action={actions.resolveConcern} className="flex w-full max-w-xl flex-col gap-4">
              <input type="hidden" name="concernId" value={concern.id} />
              <Field label="What was done about it" name="note" multiline isRequired />
              <div>
                <SubmitButton>Mark as resolved</SubmitButton>
              </div>
            </Form>
          </Alert.Content>
        </Alert>
      ))}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-8">
          <NextStep request={request} suggestions={suggestions} />

          {request.texts.length > 0 && (
            <Panel title={request.texts.length === 1 ? 'Their text' : 'Their texts'}>
              <ul className="flex flex-col gap-4">
                {request.texts.map((text) => (
                  <li key={text.id} className="flex flex-col gap-0.5">
                    <Typography className="leading-7">“{text.body}”</Typography>
                    <Muted>{format.dateTime(text.receivedAt)}</Muted>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {closed ? (
            <Panel title="Details">
              <Facts
                items={[
                  ['Phone', request.seniorPhone],
                  ['Neighborhood', request.neighborhood],
                  ...(request.address ? ([['Address', request.address]] as [string, React.ReactNode][]) : []),
                  ['When', request.preferredTime || 'Not said'],
                  ['For volunteers', request.summary],
                  ...(request.privateNotes
                    ? ([['Private notes', request.privateNotes]] as [string, React.ReactNode][])
                    : []),
                  ['Source', SOURCE_LABELS[request.source]],
                ]}
              />
            </Panel>
          ) : (
            <Panel title="Details">
              <Form action={actions.saveRequest} className="flex flex-col gap-8">
                <input type="hidden" name="requestId" value={request.id} />
                <RequestFields values={request} showAddress />
                <div className="flex flex-wrap gap-3">
                  {request.status === 'new' ? (
                    <>
                      <SubmitButton name="intent" value="confirm">
                        Save and mark confirmed
                      </SubmitButton>
                      <SubmitButton name="intent" value="save" variant="secondary">
                        Save without confirming
                      </SubmitButton>
                    </>
                  ) : (
                    <SubmitButton name="intent" value="save" variant="secondary">
                      Save changes
                    </SubmitButton>
                  )}
                </div>
              </Form>
            </Panel>
          )}

          {!closed && request.status !== 'in_progress' && (
            <Disclosure>
              <Disclosure.Heading>
                <Button slot="trigger" variant="tertiary">
                  Cancel this request
                  <Disclosure.Indicator />
                </Button>
              </Disclosure.Heading>
              <Disclosure.Content>
                <Disclosure.Body className="pt-4">
                  <Card className="p-6">
                    <Form action={actions.cancel} className="flex flex-col gap-6">
                      <input type="hidden" name="requestId" value={request.id} />
                      <Field
                        label="Why is it being cancelled?"
                        name="reason"
                        description={
                          request.visit
                            ? `${request.visit.volunteerName} has already said yes. Phone them so they know not to go.`
                            : undefined
                        }
                      />
                      <div>
                        <SubmitButton variant="danger">Cancel request</SubmitButton>
                      </div>
                    </Form>
                  </Card>
                </Disclosure.Body>
              </Disclosure.Content>
            </Disclosure>
          )}
        </div>

        <aside className="flex flex-col gap-8">
          {request.offers.length > 0 && (
            <Panel title="Volunteers asked">
              <ul className="flex flex-col divide-y divide-separator">
                {request.offers.map((offer) => (
                  <li key={offer.id} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <Typography weight="medium">{offer.volunteerName}</Typography>
                    <Muted>{OFFER_STATUS_LABELS[offer.status]}</Muted>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="History">
            <ol className="flex flex-col gap-4">
              {request.events.map((event) => (
                <li key={event.id} className="flex flex-col gap-0.5">
                  <Typography className="leading-6">{eventText(event)}</Typography>
                  <Muted>{format.dateTime(event.createdAt)}</Muted>
                </li>
              ))}
            </ol>
          </Panel>

          {pastConcerns.length > 0 && (
            <Panel title="Resolved concerns">
              <ul className="flex flex-col gap-4">
                {pastConcerns.map((concern) => (
                  <li key={concern.id} className="flex flex-col gap-0.5">
                    <Typography className="leading-6">
                      {concern.raisedByName}: “{concern.message}”
                    </Typography>
                    <Muted>Resolved: {concern.resolutionNote || 'no note'}</Muted>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </aside>
      </div>
    </Page>
  )
}
