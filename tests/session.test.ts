import { describe, expect, it } from 'vitest'
import { createSessionToken, readSessionToken, SESSION_DAYS } from '@/lib/session'

const person = '0b0e5d8e-0c53-4f0a-9d9d-0d6f0a4e1a11'

describe('session tokens', () => {
  it('round-trips the person id', () => {
    expect(readSessionToken(createSessionToken(person))).toBe(person)
  })

  it('rejects a token whose person id was swapped', () => {
    const [, expiresAt, signature] = createSessionToken(person).split('.')
    const forged = `11111111-1111-4111-8111-111111111111.${expiresAt}.${signature}`
    expect(readSessionToken(forged)).toBeNull()
  })

  it('rejects missing, malformed and expired tokens', () => {
    expect(readSessionToken(undefined)).toBeNull()
    expect(readSessionToken('nonsense')).toBeNull()
    const issued = Date.now() - (SESSION_DAYS + 1) * 24 * 3600 * 1000
    expect(readSessionToken(createSessionToken(person, issued))).toBeNull()
  })
})
