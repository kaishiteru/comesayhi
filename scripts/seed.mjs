// Fills an empty database with made-up people and requests for the demo.
// Every name, phone number and address here is fictional.
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { loadEnv } from './env.mjs'

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000)
const daysAgo = (days) => hoursAgo(days * 24)

export async function seed({ connectionString, quiet = false }) {
  const client = new pg.Client({ connectionString })
  await client.connect()

  const insert = async (table, row) => {
    const keys = Object.keys(row)
    const result = await client.query(
      `insert into ${table} (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')}) returning id`,
      Object.values(row),
    )
    return result.rows[0].id
  }

  try {
    const existing = await client.query('select count(*)::int as count from people')
    if (existing.rows[0].count > 0) {
      throw new Error('The database already has people in it. Run `npm run db:reset` to start over.')
    }

    await client.query('begin')

    const seniorCenter = await insert('organizations', {
      name: 'Maple Heights Senior Center',
      contact_name: 'Gloria Mendez',
      contact_phone: '555-0110',
    })
    const village = await insert('organizations', {
      name: 'Riverbend Neighbors Village',
      contact_name: 'Tom Albright',
      contact_phone: '555-0111',
    })
    const pantry = await insert('organizations', {
      name: 'Grace Street Community Pantry',
      contact_name: 'Denise Carter',
      contact_phone: '555-0112',
    })

    const coordinator = await insert('people', {
      role: 'coordinator',
      full_name: 'Priya Raman',
      phone: '555-0100',
      email: 'priya@example.org',
      neighborhood: 'Maple Heights',
    })

    const volunteer = (full_name, phone, organization_id, neighborhood, vettedDaysAgo, active = true) =>
      insert('people', {
        role: 'volunteer',
        full_name,
        phone,
        email: `${full_name.split(' ')[0].toLowerCase()}@example.org`,
        organization_id,
        neighborhood,
        vetting_confirmed_on: vettedDaysAgo === null ? null : daysAgo(vettedDaysAgo),
        active,
      })

    const marcus = await volunteer('Marcus Bell', '555-0121', seniorCenter, 'Maple Heights', 120)
    const sofia = await volunteer('Sofia Alvarez', '555-0122', seniorCenter, 'Maple Heights', 90)
    const jin = await volunteer('Jin Park', '555-0123', village, 'Riverbend', 200)
    const amara = await volunteer('Amara Osei', '555-0124', village, 'Riverbend', 45)
    const liam = await volunteer('Liam Fitzgerald', '555-0125', pantry, 'Old Town', 60)
    const nora = await volunteer('Nora Haddad', '555-0126', pantry, 'Old Town', 30)
    // Signed up but the pantry has not confirmed screening yet.
    await volunteer('Caleb Wright', '555-0127', pantry, 'Old Town', null)
    // Screened, but taking a break.
    await volunteer('Helen Zhou', '555-0128', seniorCenter, 'Maple Heights', 300, false)

    const request = async (row, events) => {
      const id = await insert('visit_requests', { created_by: coordinator, source: 'phone', ...row })
      for (const event of events) {
        await insert('request_events', { request_id: id, ...event })
      }
      return id
    }
    const offer = (request_id, volunteer_id, status, at) =>
      insert('offers', {
        request_id,
        volunteer_id,
        status,
        created_at: at,
        responded_at: status === 'pending' ? null : at,
      })

    // Waiting for a callback.
    await request(
      {
        senior_name: 'Dorothy Whitfield',
        senior_phone: '555-0141',
        kind: 'company',
        summary: 'Would like someone to sit and talk for an hour. Enjoys crosswords.',
        neighborhood: 'Maple Heights',
        preferred_time: 'A weekday afternoon',
        status: 'new',
        created_at: hoursAgo(2),
      },
      [{ actor_id: coordinator, kind: 'created', created_at: hoursAgo(2) }],
    )
    // Texted the line instead of phoning.
    const texted = await request(
      {
        senior_name: 'Someone who texted',
        senior_phone: '555-0151',
        kind: 'company',
        neighborhood: '',
        status: 'new',
        source: 'text',
        created_by: null,
        created_at: hoursAgo(1),
      },
      [{ kind: 'texted', created_at: hoursAgo(1) }],
    )
    await insert('inbound_texts', {
      provider_message_id: 'seed-text-1',
      from_phone: '555-0151',
      body: 'Hello, this is Beatrice on Ferry Lane. Could someone come by for a chat one afternoon?',
      request_id: texted,
      received_at: hoursAgo(1),
    })
    await request(
      {
        senior_name: 'Harold Jennings',
        senior_phone: '555-0142',
        kind: 'groceries',
        summary: 'Needs a hand getting a few groceries home from the corner market.',
        private_notes: 'Message was hard to hear. Daughter may have called on his behalf.',
        neighborhood: 'Riverbend',
        preferred_time: 'This week',
        status: 'new',
        source: 'family',
        created_at: hoursAgo(31),
      },
      [{ actor_id: coordinator, kind: 'created', created_at: hoursAgo(31) }],
    )

    // Called back and ready to offer.
    await request(
      {
        senior_name: 'Eleanor Brooks',
        senior_phone: '555-0143',
        kind: 'walk',
        summary: 'A slow walk around Linden Park and a sit on the bench. Uses a cane.',
        neighborhood: 'Maple Heights',
        address: '14 Linden Court, Apt 2B',
        preferred_time: 'Thursday morning',
        status: 'confirmed',
        confirmed_at: hoursAgo(5),
        created_at: hoursAgo(20),
      },
      [
        { actor_id: coordinator, kind: 'created', created_at: hoursAgo(20) },
        { actor_id: coordinator, kind: 'confirmed', created_at: hoursAgo(5) },
      ],
    )

    // Offered, nobody has said yes yet.
    const walter = await request(
      {
        senior_name: 'Walter Kowalski',
        senior_phone: '555-0144',
        kind: 'company',
        summary: 'Retired bus driver who would like company and a game of checkers.',
        neighborhood: 'Old Town',
        address: '302 Grace Street',
        preferred_time: 'Saturday afternoon',
        status: 'offered',
        confirmed_at: hoursAgo(28),
        created_at: hoursAgo(40),
      },
      [
        { actor_id: coordinator, kind: 'created', created_at: hoursAgo(40) },
        { actor_id: coordinator, kind: 'confirmed', created_at: hoursAgo(28) },
        { actor_id: coordinator, kind: 'offered', note: 'Offered to 2 volunteers', created_at: hoursAgo(27) },
      ],
    )
    await offer(walter, liam, 'pending', hoursAgo(27))
    await offer(walter, nora, 'pending', hoursAgo(27))

    // Matched, visit coming up.
    const ruth = await request(
      {
        senior_name: 'Ruth Okafor',
        senior_phone: '555-0145',
        kind: 'walk',
        summary: 'A walk along the river path. Likes to talk about gardening.',
        neighborhood: 'Riverbend',
        address: '77 Ferry Lane',
        preferred_time: 'Friday at 10am',
        status: 'matched',
        confirmed_at: daysAgo(2),
        created_at: daysAgo(3),
      },
      [
        { actor_id: coordinator, kind: 'created', created_at: daysAgo(3) },
        { actor_id: coordinator, kind: 'confirmed', created_at: daysAgo(2) },
        { actor_id: coordinator, kind: 'offered', note: 'Offered to 2 volunteers', created_at: daysAgo(2) },
        { actor_id: jin, kind: 'accepted', created_at: hoursAgo(30) },
      ],
    )
    await offer(ruth, jin, 'accepted', hoursAgo(30))
    await offer(ruth, amara, 'withdrawn', hoursAgo(30))
    await insert('visits', { request_id: ruth, volunteer_id: jin, created_at: hoursAgo(30) })

    // Finished visits. `followUp` null means the coordinator still needs to ring.
    const finished = async (row, volunteerId, daysBack, followUp) => {
      const start = hoursAgo(daysBack * 24 + 1)
      const end = daysAgo(daysBack)
      const id = await request(
        { ...row, status: 'completed', confirmed_at: daysAgo(daysBack + 2), created_at: daysAgo(daysBack + 3) },
        [
          { actor_id: coordinator, kind: 'created', created_at: daysAgo(daysBack + 3) },
          { actor_id: coordinator, kind: 'confirmed', created_at: daysAgo(daysBack + 2) },
          { actor_id: coordinator, kind: 'offered', note: 'Offered to 1 volunteer', created_at: daysAgo(daysBack + 2) },
          { actor_id: volunteerId, kind: 'accepted', created_at: daysAgo(daysBack + 1) },
          { actor_id: volunteerId, kind: 'checked_in', created_at: start },
          { actor_id: volunteerId, kind: 'checked_out', created_at: end },
          ...(followUp
            ? [{ actor_id: coordinator, kind: 'follow_up', note: followUp.note, created_at: hoursAgo(daysBack * 24 - 3) }]
            : []),
        ],
      )
      await offer(id, volunteerId, 'accepted', daysAgo(daysBack + 1))
      const visitId = await insert('visits', {
        request_id: id,
        volunteer_id: volunteerId,
        checked_in_at: start,
        checked_out_at: end,
        come_again: followUp ? followUp.comeAgain : null,
        follow_up_note: followUp ? followUp.note : '',
        followed_up_at: followUp ? hoursAgo(daysBack * 24 - 3) : null,
        created_at: daysAgo(daysBack + 1),
      })
      await insert('goodwill_entries', { volunteer_id: volunteerId, visit_id: visitId, created_at: end })
    }

    await finished(
      {
        senior_name: 'Frank DeLuca',
        senior_phone: '555-0146',
        kind: 'groceries',
        summary: 'Help carrying a weekly shop home from the market two blocks away.',
        neighborhood: 'Maple Heights',
        address: '9 Birch Row',
        preferred_time: 'Tuesday morning',
      },
      marcus,
      1,
      null,
    )
    await finished(
      {
        senior_name: 'Mabel Tran',
        senior_phone: '555-0147',
        kind: 'company',
        summary: 'Tea and a chat. Loves old movies.',
        neighborhood: 'Riverbend',
        address: '18 Willow Terrace',
        preferred_time: 'Sunday afternoon',
      },
      jin,
      6,
      { comeAgain: true, note: 'Said Jin was lovely and asked for the same day next week.' },
    )
    await finished(
      {
        senior_name: 'Mabel Tran',
        senior_phone: '555-0147',
        kind: 'company',
        summary: 'Tea and a chat. Loves old movies.',
        neighborhood: 'Riverbend',
        address: '18 Willow Terrace',
        preferred_time: 'Sunday afternoon',
      },
      jin,
      13,
      { comeAgain: true, note: 'Happy with the visit.' },
    )
    await finished(
      {
        senior_name: 'George Pappas',
        senior_phone: '555-0148',
        kind: 'walk',
        summary: 'A walk to the library and back.',
        neighborhood: 'Maple Heights',
        address: '51 Maple Avenue',
        preferred_time: 'Wednesday at 2pm',
      },
      sofia,
      4,
      { comeAgain: true, note: 'Would like Sofia again, any Wednesday.' },
    )
    await finished(
      {
        senior_name: 'Irene Novak',
        senior_phone: '555-0149',
        kind: 'phone_call',
        summary: 'A friendly phone call in the evening.',
        neighborhood: 'Old Town',
        preferred_time: 'Any evening',
      },
      marcus,
      9,
      { comeAgain: false, note: 'Enjoyed it but her niece is visiting for the month. Check back in January.' },
    )

    await request(
      {
        senior_name: 'Stanley Moore',
        senior_phone: '555-0150',
        kind: 'company',
        summary: 'Wanted a visitor on Sunday.',
        neighborhood: 'Old Town',
        preferred_time: 'Sunday',
        status: 'cancelled',
        created_at: daysAgo(8),
      },
      [
        { actor_id: coordinator, kind: 'created', created_at: daysAgo(8) },
        { actor_id: coordinator, kind: 'cancelled', note: 'His son is coming to stay instead.', created_at: daysAgo(7) },
      ],
    )

    await client.query('commit')
    if (!quiet) console.log('seeded demo data')
  } catch (error) {
    await client.query('rollback').catch(() => {})
    throw error
  } finally {
    await client.end()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadEnv()
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    console.error('DATABASE_URL is not set. Copy .env.example to .env.local first.')
    process.exit(1)
  }
  try {
    await seed({ connectionString })
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
