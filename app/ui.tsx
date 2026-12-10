import { lookUpNotice } from '@/lib/notices'
import { KIND_LABELS, type RequestKind } from '@/lib/types'

export type PageParams<T = Record<string, never>> = {
  params: Promise<T>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export function Notice({ code }: { code: string | string[] | undefined }) {
  const notice = lookUpNotice(code)
  if (!notice) return null
  return (
    <p className={`notice notice-${notice.tone}`} role="status">
      {notice.text}
    </p>
  )
}

export function Loading() {
  return (
    <p className="loading" role="status">
      Loading…
    </p>
  )
}

export function KindTag({ kind }: { kind: RequestKind }) {
  return <span className={`tag tag-${kind}`}>{KIND_LABELS[kind]}</span>
}

export function Goodwill({ total, big = false }: { total: number; big?: boolean }) {
  return (
    <span className={big ? 'goodwill goodwill-big' : 'goodwill'} aria-label={`${total} goodwill`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        />
      </svg>
      {total} goodwill
    </span>
  )
}
