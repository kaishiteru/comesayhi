'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { homeFor, isDemoMode, requireRole } from '@/lib/auth'
import { DomainError, type DomainErrorCode } from '@/lib/errors'
import type { SuccessCode } from '@/lib/notices'
import { addVolunteer, getPerson } from '@/lib/people'
import {
  cancelRequest,
  createRequest,
  offerRequest,
  recordFollowUp,
  resolveConcern,
  updateRequest,
  type RequestInput,
} from '@/lib/requests'
import { createSessionToken, SESSION_COOKIE, SESSION_DAYS } from '@/lib/session'
import type { RequestKind, RequestSource } from '@/lib/types'
import { checkIn, checkOut, raiseConcern, releaseVisit, respondToOffer } from '@/lib/visits'

function text(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

/** Runs a domain call and returns the rule it broke, if any. Bugs still throw. */
async function attempt<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; error: null } | { value: null; error: DomainErrorCode }> {
  try {
    return { value: await fn(), error: null }
  } catch (error) {
    if (error instanceof DomainError) return { value: null, error: error.code }
    throw error
  }
}

function withNotice(path: string, code: SuccessCode | DomainErrorCode): string {
  return `${path}?notice=${code}`
}

// --- Signing in (demo only) ---

export async function signInAs(formData: FormData): Promise<void> {
  if (!isDemoMode()) redirect('/')
  const person = await getPerson(text(formData, 'personId'))
  if (!person || !person.active) redirect('/')
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, createSessionToken(person.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600,
  })
  redirect(homeFor(person.role))
}

export async function signOut(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  redirect('/')
}

// --- Coordinator ---

function requestInput(formData: FormData): RequestInput {
  return {
    seniorName: text(formData, 'seniorName'),
    seniorPhone: text(formData, 'seniorPhone'),
    kind: text(formData, 'kind') as RequestKind,
    summary: text(formData, 'summary'),
    privateNotes: text(formData, 'privateNotes'),
    neighborhood: text(formData, 'neighborhood'),
    address: text(formData, 'address'),
    preferredTime: text(formData, 'preferredTime'),
    source: text(formData, 'source') as RequestSource,
  }
}

export async function createRequestAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const result = await attempt(() => createRequest(actor.id, requestInput(formData)))
  if (result.error) redirect(withNotice('/coordinator/requests/new', result.error))
  redirect(withNotice(`/coordinator/requests/${result.value}`, 'request_logged'))
}

export async function saveRequestAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const id = text(formData, 'requestId')
  const confirm = text(formData, 'intent') === 'confirm'
  const result = await attempt(() => updateRequest(actor.id, id, requestInput(formData), { confirm }))
  const page = `/coordinator/requests/${encodeURIComponent(id)}`
  redirect(withNotice(page, result.error ?? (confirm ? 'request_confirmed' : 'request_saved')))
}

export async function offerAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const id = text(formData, 'requestId')
  const volunteerIds = formData.getAll('volunteerId').filter((v): v is string => typeof v === 'string')
  const result = await attempt(() => offerRequest(actor.id, id, volunteerIds))
  redirect(withNotice(`/coordinator/requests/${encodeURIComponent(id)}`, result.error ?? 'offers_sent'))
}

export async function cancelAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const id = text(formData, 'requestId')
  const result = await attempt(() => cancelRequest(actor.id, id, text(formData, 'reason')))
  redirect(
    withNotice(`/coordinator/requests/${encodeURIComponent(id)}`, result.error ?? 'request_cancelled'),
  )
}

export async function followUpAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const id = text(formData, 'requestId')
  const comeAgain = text(formData, 'comeAgain') === 'yes'
  const result = await attempt(() => recordFollowUp(actor.id, id, comeAgain, text(formData, 'note')))
  redirect(
    withNotice(`/coordinator/requests/${encodeURIComponent(id)}`, result.error ?? 'follow_up_saved'),
  )
}

export async function resolveConcernAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const result = await attempt(() =>
    resolveConcern(actor.id, text(formData, 'concernId'), text(formData, 'note')),
  )
  if (result.error) redirect(withNotice('/coordinator', result.error))
  redirect(withNotice(`/coordinator/requests/${result.value}`, 'concern_resolved'))
}

export async function addVolunteerAction(formData: FormData): Promise<void> {
  const actor = await requireRole('coordinator')
  const result = await attempt(() =>
    addVolunteer(actor.id, {
      fullName: text(formData, 'fullName'),
      phone: text(formData, 'phone'),
      organizationId: text(formData, 'organizationId'),
      neighborhood: text(formData, 'neighborhood'),
      vettingConfirmed: text(formData, 'vettingConfirmed') === 'yes',
    }),
  )
  redirect(withNotice('/coordinator/volunteers', result.error ?? 'volunteer_added'))
}

// --- Volunteer ---

export async function respondToOfferAction(formData: FormData): Promise<void> {
  const actor = await requireRole('volunteer')
  const answer = text(formData, 'answer') === 'accept' ? 'accept' : 'decline'
  const result = await attempt(() => respondToOffer(actor.id, text(formData, 'offerId'), answer))
  if (result.error) redirect(withNotice('/volunteer', result.error))
  if (result.value) redirect(withNotice(`/volunteer/visits/${result.value}`, 'accepted'))
  redirect(withNotice('/volunteer', 'declined'))
}

export async function checkInAction(formData: FormData): Promise<void> {
  const actor = await requireRole('volunteer')
  const id = text(formData, 'visitId')
  const result = await attempt(() => checkIn(actor.id, id))
  redirect(withNotice(`/volunteer/visits/${encodeURIComponent(id)}`, result.error ?? 'checked_in'))
}

export async function checkOutAction(formData: FormData): Promise<void> {
  const actor = await requireRole('volunteer')
  const id = text(formData, 'visitId')
  const result = await attempt(() => checkOut(actor.id, id))
  redirect(withNotice(`/volunteer/visits/${encodeURIComponent(id)}`, result.error ?? 'checked_out'))
}

export async function releaseVisitAction(formData: FormData): Promise<void> {
  const actor = await requireRole('volunteer')
  const id = text(formData, 'visitId')
  const result = await attempt(() => releaseVisit(actor.id, id))
  if (result.error) redirect(withNotice(`/volunteer/visits/${encodeURIComponent(id)}`, result.error))
  redirect(withNotice('/volunteer', 'released'))
}

export async function raiseConcernAction(formData: FormData): Promise<void> {
  const actor = await requireRole('volunteer')
  const id = text(formData, 'visitId')
  const result = await attempt(() => raiseConcern(actor.id, id, text(formData, 'message')))
  redirect(withNotice(`/volunteer/visits/${encodeURIComponent(id)}`, result.error ?? 'concern_sent'))
}
