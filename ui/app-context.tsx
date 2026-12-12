'use client'

import { createContext, useContext } from 'react'

export type FormAction = (formData: FormData) => void | Promise<void>

/** Everything a screen can do. The real app passes server actions; the preview passes in-browser ones. */
export type AppActions = {
  signIn: FormAction
  signOut: FormAction
  createRequest: FormAction
  saveRequest: FormAction
  offer: FormAction
  cancel: FormAction
  followUp: FormAction
  resolveConcern: FormAction
  addVolunteer: FormAction
  respondToOffer: FormAction
  checkIn: FormAction
  checkOut: FormAction
  releaseVisit: FormAction
  raiseConcern: FormAction
}

export type AppConfig = {
  actions: AppActions
  timeZone: string
}

const AppContext = createContext<AppConfig | null>(null)

export function AppProvider({ value, children }: { value: AppConfig; children: React.ReactNode }) {
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppConfig {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}
