// Signed session tokens. Kept free of Next.js imports so it can be unit tested.
import { createHmac, timingSafeEqual } from 'node:crypto'

export const SESSION_COOKIE = 'csh_session'
export const SESSION_DAYS = 30

function secret(): string {
  const value = process.env.SESSION_SECRET
  if (!value || value.length < 16) {
    throw new Error('SESSION_SECRET must be set to at least 16 characters.')
  }
  return value
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

/** A token of the form `personId.expiresAt.signature`. */
export function createSessionToken(personId: string, now = Date.now()): string {
  const expiresAt = now + SESSION_DAYS * 24 * 3600 * 1000
  const payload = `${personId}.${expiresAt}`
  return `${payload}.${sign(payload)}`
}

/** The person id inside a token, or null if it is missing, altered or expired. */
export function readSessionToken(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [personId, expiresAt, signature] = parts
  const expected = Buffer.from(sign(`${personId}.${expiresAt}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (!(Number(expiresAt) > now)) return null
  return personId
}
