'use client'

import { useRouter } from 'next/navigation'
import { RouterProvider } from 'react-aria-components'
import { AppProvider, type AppActions } from '@/ui/app-context'

/** Gives the screens their actions and time zone, and makes HeroUI links use Next's router. */
export function Providers({
  actions,
  timeZone,
  children,
}: {
  actions: AppActions
  timeZone: string
  children: React.ReactNode
}) {
  const router = useRouter()
  return (
    <RouterProvider navigate={(href) => router.push(href)}>
      <AppProvider value={{ actions, timeZone }}>{children}</AppProvider>
    </RouterProvider>
  )
}
