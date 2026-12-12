import { Button } from '@heroui/react'
import { useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import * as store from './store'
import { DEFAULT_TIME_ZONE } from '@/lib/format'
import { AppProvider } from '@/ui/app-context'
import { RequestsView, NewRequestView, VolunteersView } from '@/ui/views/coordinator'
import { HomeView } from '@/ui/views/home'
import { RequestView } from '@/ui/views/request'
import { NotFoundView, TopBar } from '@/ui/views/shell'
import { HistoryView, VisitView, VolunteerHomeView } from '@/ui/views/volunteer'

/*
 * The browser-only preview: the app's real screens (ui/views) running on made-up data held in
 * memory. `npm run preview:build` bundles this into preview/index.html.
 */

function Screen() {
  const { path, notice } = store.getState()
  const me = store.currentPerson()

  if (path === '/') {
    return (
      <HomeView
        demo
        people={store.listPeople()}
        current={me}
        currentHome={me ? (me.role === 'coordinator' ? '/coordinator' : '/volunteer') : null}
      />
    )
  }

  if (path.startsWith('/coordinator') && me?.role === 'coordinator') {
    if (path === '/coordinator') {
      return (
        <RequestsView
          requests={store.listRequests()}
          concerns={store.listOpenConcerns()}
          notice={notice}
          now={new Date()}
        />
      )
    }
    if (path === '/coordinator/requests/new') return <NewRequestView notice={notice} />
    if (path === '/coordinator/volunteers') {
      return (
        <VolunteersView
          volunteers={store.listVolunteers()}
          organizations={store.listOrganizations()}
          notice={notice}
        />
      )
    }
    const request = store.getRequest(path.replace('/coordinator/requests/', ''))
    if (request) {
      return <RequestView request={request} suggestions={store.suggestVolunteers(request.id)} notice={notice} />
    }
  }

  if (path.startsWith('/volunteer') && me?.role === 'volunteer') {
    const goodwill = store.goodwillTotal(me.id)
    if (path === '/volunteer') {
      return (
        <VolunteerHomeView
          volunteer={me}
          offers={me.vetted ? store.listOffers(me.id) : []}
          visits={store.listUpcomingVisits(me.id)}
          goodwill={goodwill}
          notice={notice}
        />
      )
    }
    if (path === '/volunteer/history') {
      return <HistoryView history={store.listHistory(me.id)} goodwill={goodwill} />
    }
    const visit = store.getVisit(me.id, path.replace('/volunteer/visits/', ''))
    if (visit) return <VisitView visit={visit} goodwill={goodwill} notice={notice} />
  }

  return <NotFoundView />
}

function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState)

  // Links in the screens point at the real app's paths. Here they change the screen instead.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href]')
      const href = link?.getAttribute('href')
      if (!href || !href.startsWith('/')) return
      event.preventDefault()
      event.stopPropagation()
      store.go(href)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return (
    <AppProvider value={{ actions: store.actions, timeZone: DEFAULT_TIME_ZONE }}>
      <div className="bg-background-inverse text-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2 sm:px-8">
          <p className="text-sm">Preview: everyone here is made up, and changes reset when you reload.</p>
          <div className="flex flex-wrap gap-2">
            {store.currentPerson()?.role === 'coordinator' && (
              <Button size="sm" variant="secondary" onPress={store.simulateText}>
                Simulate a text from a senior
              </Button>
            )}
            <Button size="sm" variant="secondary" onPress={store.startOver}>
              Start over
            </Button>
          </div>
        </div>
      </div>
      <TopBar person={store.currentPerson()} demo />
      {/* A new key on every change makes forms start fresh, as they do after a page load. */}
      <main key={state.version}>
        <Screen />
      </main>
    </AppProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
