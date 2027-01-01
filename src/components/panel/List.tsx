import { DownloadSimple } from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import type { ReactNode } from 'react'

export function ExportLink({ href, label = 'Export CSV' }: { href: string; label?: string }) {
  return <a href={href} download className="btn h-9"><DownloadSimple size={16} aria-hidden />{label}</a>
}

/* Search on the left, export on the right. `keep` carries other choices through a search. */
export function ListBar({ path, q, placeholder, keep, children }: { path: string; q: string; placeholder: string; keep?: Record<string, string>; children?: ReactNode }) {
  const clear = keep ? `${path}?${new URLSearchParams(keep)}` : path
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <form action={path} role="search" className="flex w-full items-center gap-2 sm:w-auto">
        {Object.entries(keep ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input key={q} name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="input !mt-0 !min-h-9 min-w-0 flex-1 sm:!w-64 sm:flex-none" />
        <button className="btn h-9">Search</button>
        {q ? <Link href={clear} className="text-sm font-semibold text-brand underline">Clear</Link> : null}
      </form>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export const pageHref = (path: string, params: Record<string, string | number>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 1).map(([k, v]) => [k, String(v)]))
  return s.size ? `${path}?${s}` : path
}

export function Tabs({ label, items }: { label: string; items: { label: string; href: string; count: number; on: boolean; alert?: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto">
      {items.map((t) => (
        <Link key={t.label} href={t.href} aria-current={t.on ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ${t.on ? 'bg-white shadow-sm' : 'text-muted hover:bg-white/60'}`}>
          {t.label}
          <span className={`chip ${t.alert && t.count ? 'bg-brand text-white' : 'bg-line'}`}>{t.count}</span>
        </Link>
      ))}
    </nav>
  )
}

export function Pager({ page, pages, total, href, noun = 'orders' }: { page: number; pages: number; total: number; href: (page: number) => string; noun?: string }) {
  if (pages < 2) return null
  const step = (to: number, text: string) =>
    to >= 1 && to <= pages ? <Link href={href(to)} className="btn h-9">{text}</Link> : <span className="btn h-9 opacity-40">{text}</span>
  return (
    <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
      <span>Page {page} of {pages}, {total} {noun}</span>
      <span className="flex gap-2">{step(page - 1, 'Previous')}{step(page + 1, 'Next')}</span>
    </nav>
  )
}
