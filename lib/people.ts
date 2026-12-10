import { isUuid, query, queryOne } from './db'
import { DomainError } from './errors'
import type { Person, Role } from './types'

type PersonRow = {
  id: string
  role: Role
  full_name: string
  phone: string
  organization_name: string | null
  neighborhood: string
  vetting_confirmed_on: Date | null
  active: boolean
}

const PERSON_COLUMNS = `
  p.id, p.role, p.full_name, p.phone, o.name as organization_name,
  p.neighborhood, p.vetting_confirmed_on, p.active`

function toPerson(row: PersonRow): Person {
  return {
    id: row.id,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    organizationName: row.organization_name,
    neighborhood: row.neighborhood,
    vetted: row.vetting_confirmed_on !== null,
    active: row.active,
  }
}

export async function getPerson(id: string): Promise<Person | null> {
  if (!isUuid(id)) return null
  const row = await queryOne<PersonRow>(
    `select ${PERSON_COLUMNS} from people p
     left join organizations o on o.id = p.organization_id
     where p.id = $1`,
    [id],
  )
  return row ? toPerson(row) : null
}

/** Everyone who can sign in: used by the demo sign-in picker. */
export async function listPeople(): Promise<Person[]> {
  const rows = await query<PersonRow>(
    `select ${PERSON_COLUMNS} from people p
     left join organizations o on o.id = p.organization_id
     where p.active
     order by p.role, p.full_name`,
  )
  return rows.map(toPerson)
}

export async function requireCoordinator(actorId: string): Promise<Person> {
  const person = await getPerson(actorId)
  if (!person || person.role !== 'coordinator' || !person.active) {
    throw new DomainError('not_allowed')
  }
  return person
}

export async function requireVolunteer(actorId: string): Promise<Person> {
  const person = await getPerson(actorId)
  if (!person || person.role !== 'volunteer' || !person.active) {
    throw new DomainError('not_allowed')
  }
  return person
}

export type VolunteerSummary = {
  id: string
  fullName: string
  phone: string
  organizationName: string | null
  neighborhood: string
  vettingConfirmedOn: Date | null
  active: boolean
  visitsCompleted: number
  goodwill: number
}

export async function listVolunteers(actorId: string): Promise<VolunteerSummary[]> {
  await requireCoordinator(actorId)
  const rows = await query<{
    id: string
    full_name: string
    phone: string
    organization_name: string | null
    neighborhood: string
    vetting_confirmed_on: Date | null
    active: boolean
    visits_completed: number
    goodwill: number
  }>(
    `select p.id, p.full_name, p.phone, o.name as organization_name, p.neighborhood,
            p.vetting_confirmed_on, p.active,
            (select count(*)::int from visits v
              where v.volunteer_id = p.id and v.checked_out_at is not null) as visits_completed,
            (select coalesce(sum(g.points), 0)::int from goodwill_entries g
              where g.volunteer_id = p.id) as goodwill
     from people p
     left join organizations o on o.id = p.organization_id
     where p.role = 'volunteer'
     order by p.active desc, p.full_name`,
  )
  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    organizationName: row.organization_name,
    neighborhood: row.neighborhood,
    vettingConfirmedOn: row.vetting_confirmed_on,
    active: row.active,
    visitsCompleted: row.visits_completed,
    goodwill: row.goodwill,
  }))
}

export type Organization = { id: string; name: string }

export async function listOrganizations(): Promise<Organization[]> {
  return query<Organization>('select id, name from organizations order by name')
}

export type NewVolunteer = {
  fullName: string
  phone: string
  organizationId: string
  neighborhood: string
  /** True only when the partner organization has confirmed its screening. */
  vettingConfirmed: boolean
}

export async function addVolunteer(actorId: string, input: NewVolunteer): Promise<string> {
  await requireCoordinator(actorId)
  const fullName = input.fullName.trim()
  const neighborhood = input.neighborhood.trim()
  if (!fullName || !neighborhood || !isUuid(input.organizationId)) {
    throw new DomainError('missing_fields')
  }
  const row = await queryOne<{ id: string }>(
    `insert into people (role, full_name, phone, organization_id, neighborhood, vetting_confirmed_on)
     values ('volunteer', $1, $2, $3, $4, case when $5 then current_date end)
     returning id`,
    [fullName, input.phone.trim(), input.organizationId, neighborhood, input.vettingConfirmed],
  )
  return row!.id
}
