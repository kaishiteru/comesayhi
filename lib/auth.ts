import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPerson } from './people'
import { readSessionToken, SESSION_COOKIE } from './session'
import type { Person, Role } from './types'

/** Demo mode lets visitors sign in as any seeded person. Off unless explicitly enabled. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true'
}

export async function getCurrentPerson(): Promise<Person | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const personId = readSessionToken(token)
  if (!personId) return null
  const person = await getPerson(personId)
  return person && person.active ? person : null
}

/** The signed-in person, or a redirect to the front page if they lack the role. */
export async function requireRole(role: Role): Promise<Person> {
  const person = await getCurrentPerson()
  if (!person || person.role !== role) redirect('/')
  return person
}

export function homeFor(role: Role): string {
  return role === 'coordinator' ? '/coordinator' : '/volunteer'
}
