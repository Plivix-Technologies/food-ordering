import Link from 'next/link'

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

export function Pager({ page, pages, total, href }: { page: number; pages: number; total: number; href: (page: number) => string }) {
  if (pages < 2) return null
  const step = (to: number, text: string) =>
    to >= 1 && to <= pages ? <Link href={href(to)} className="btn h-9">{text}</Link> : <span className="btn h-9 opacity-40">{text}</span>
  return (
    <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
      <span>Page {page} of {pages}, {total} orders</span>
      <span className="flex gap-2">{step(page - 1, 'Previous')}{step(page + 1, 'Next')}</span>
    </nav>
  )
}
