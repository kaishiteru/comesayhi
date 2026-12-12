'use client'

import { Button, Form, Typography } from '@heroui/react'
import { Link as RouterLink } from 'react-aria-components'
import { useApp } from '../app-context'
import { ButtonLink, Page, PageHeader } from '../kit'
import type { Person } from '@/lib/types'

const NAV = {
  coordinator: [
    { href: '/coordinator', label: 'Requests' },
    { href: '/coordinator/volunteers', label: 'Volunteers' },
  ],
  volunteer: [
    { href: '/volunteer', label: 'Visits' },
    { href: '/volunteer/history', label: 'History' },
  ],
}

const navLink =
  'rounded-lg px-3 py-2 text-sm font-medium text-foreground outline-offset-2 outline-focus hover:bg-default data-[focus-visible]:outline-2'

/** The bar across the top of every page: name of the app, the signed-in person's pages, and sign out. */
export function TopBar({ person, demo }: { person: Person | null; demo: boolean }) {
  const { actions } = useApp()
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 sm:px-8">
        <RouterLink
          href="/"
          className="rounded-lg text-lg font-semibold text-foreground outline-offset-4 outline-focus data-[focus-visible]:outline-2"
        >
          Come Say Hi
        </RouterLink>
        {person && (
          <>
            <nav aria-label="Main" className="flex items-center gap-1">
              {NAV[person.role].map((link) => (
                <RouterLink key={link.href} href={link.href} className={navLink}>
                  {link.label}
                </RouterLink>
              ))}
            </nav>
            <Form action={actions.signOut} className="ml-auto flex items-center gap-3">
              <Typography type="body-sm" color="muted">
                {person.fullName}
              </Typography>
              <Button type="submit" variant="outline" size="sm">
                {demo ? 'Switch person' : 'Sign out'}
              </Button>
            </Form>
          </>
        )}
      </div>
    </header>
  )
}

export function NotFoundView() {
  return (
    <Page narrow>
      <PageHeader
        title="We couldn't find that page"
        description="It may have been cancelled, or the link may be out of date."
      />
      <div>
        <ButtonLink href="/">Back to the start</ButtonLink>
      </div>
    </Page>
  )
}
