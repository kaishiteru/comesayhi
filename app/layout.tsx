import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import * as actions from './actions'
import { Providers } from './providers'
import { getCurrentPerson, isDemoMode } from '@/lib/auth'
import { DEFAULT_TIME_ZONE } from '@/lib/format'
import { TopBar } from '@/ui/views/shell'
import './globals.css'

export const metadata: Metadata = {
  title: 'Come Say Hi',
  description: 'Neighbors visiting neighbors: older adults ask for a visit by phone and screened local volunteers say yes.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1d5c4f',
}

async function AccountBar() {
  const person = await getCurrentPerson()
  return <TopBar person={person} demo={isDemoMode()} />
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" data-theme="light">
      <body className="bg-background text-foreground">
        <Providers
          timeZone={process.env.APP_TIME_ZONE || DEFAULT_TIME_ZONE}
          actions={{
            signIn: actions.signInAs,
            signOut: actions.signOut,
            createRequest: actions.createRequestAction,
            saveRequest: actions.saveRequestAction,
            offer: actions.offerAction,
            cancel: actions.cancelAction,
            followUp: actions.followUpAction,
            resolveConcern: actions.resolveConcernAction,
            addVolunteer: actions.addVolunteerAction,
            respondToOffer: actions.respondToOfferAction,
            checkIn: actions.checkInAction,
            checkOut: actions.checkOutAction,
            releaseVisit: actions.releaseVisitAction,
            raiseConcern: actions.raiseConcernAction,
          }}
        >
          <Suspense fallback={<TopBar person={null} demo={false} />}>
            <AccountBar />
          </Suspense>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  )
}
