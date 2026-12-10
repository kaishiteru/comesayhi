import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { signOut } from './actions'
import { getCurrentPerson, isDemoMode } from '@/lib/auth'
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

async function AccountNav() {
  const person = await getCurrentPerson()
  if (!person) return null
  const links =
    person.role === 'coordinator'
      ? [
          { href: '/coordinator', label: 'Requests' },
          { href: '/coordinator/volunteers', label: 'Volunteers' },
        ]
      : [
          { href: '/volunteer', label: 'Visits' },
          { href: '/volunteer/history', label: 'History' },
        ]
  return (
    <>
      <nav className="topnav" aria-label="Main">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <form action={signOut} className="account">
        <span className="account-name">{person.fullName}</span>
        <button type="submit" className="btn btn-quiet btn-small">
          {isDemoMode() ? 'Switch person' : 'Sign out'}
        </button>
      </form>
    </>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/" className="wordmark">
              <span className="wordmark-dot" aria-hidden="true" />
              Come Say Hi
            </Link>
            <Suspense fallback={null}>
              <AccountNav />
            </Suspense>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}
