import { query, queryOne } from '@/lib/db'
import type { RequestInput } from '@/lib/requests'

export async function emptyDatabase(): Promise<void> {
  await query(
    `truncate inbound_texts, concerns, request_events, goodwill_entries, visits, offers, visit_requests,
              people, organizations cascade`,
  )
}

export type World = {
  coordinator: string
  ana: string
  ben: string
  unvetted: string
  inactive: string
}

/** One partner organization, a coordinator and four volunteers. */
export async function createWorld(): Promise<World> {
  const org = await queryOne<{ id: string }>(
    `insert into organizations (name) values ('Test Senior Center') returning id`,
  )
  const person = async (role: string, name: string, vetted: boolean, active = true) => {
    const row = await queryOne<{ id: string }>(
      `insert into people (role, full_name, organization_id, neighborhood, vetting_confirmed_on, active)
       values ($1, $2, $3, 'Maple Heights', case when $4 then current_date end, $5)
       returning id`,
      [role, name, role === 'volunteer' ? org!.id : null, vetted, active],
    )
    return row!.id
  }
  return {
    coordinator: await person('coordinator', 'Cora Coordinator', false),
    ana: await person('volunteer', 'Ana Volunteer', true),
    ben: await person('volunteer', 'Ben Volunteer', true),
    unvetted: await person('volunteer', 'Uma Unvetted', false),
    inactive: await person('volunteer', 'Ian Inactive', true, false),
  }
}

export const dorothy: RequestInput = {
  seniorName: 'Dorothy Whitfield',
  seniorPhone: '555-0141',
  kind: 'company',
  summary: 'Would like someone to sit and talk.',
  privateNotes: 'Hard of hearing.',
  neighborhood: 'Maple Heights',
  address: '',
  preferredTime: 'Thursday afternoon',
  source: 'phone',
}

export const dorothyAddress = '14 Linden Court, Apt 2B'
