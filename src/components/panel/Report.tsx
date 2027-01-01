import Link from 'next/link'
import { gbp } from '@/lib/money'
import { PERIODS, type salesReport } from '@/lib/report'
import { matches, paginate } from '@/lib/table'
import { ExportLink, ListBar, pageHref, Pager } from './List'
import { PageHead } from './Shell'

type Data = Awaited<ReturnType<typeof salesReport>>

type Agency = { q: string; page: number; dishes: number }

/* The same report for both panels. `agency` adds commission, the split by restaurant, search and export. */
export function Report({ data, period, base, agency }: { data: Data; period: string; base: string; agency?: Agency }) {
  const commission = data.restaurants.reduce((sum, r) => sum + r.commission, 0)
  const stats: [string, string][] = [
    ['Orders', String(data.orders)],
    ['Food sales', gbp(data.food - data.discount)],
    ['Discounts given', gbp(data.discount)],
    ['Delivery fees', gbp(data.delivery)],
    ['Cash taken', gbp(data.total)],
    ...(agency ? ([['Agency commission', gbp(commission)]] as [string, string][]) : []),
  ]
  const cell = 'py-1.5 pr-3'
  const q = agency?.q ?? ''
  // The agency's two tables are searched together and paged apart; a restaurant sees its ten best.
  const shops = paginate(data.restaurants.filter((r) => matches(q, r.name)), agency?.page ?? 1, 10)
  const sold = agency ? paginate(data.dishes.filter((d) => matches(q, d.name)), agency.dishes, 10) : null
  const dishRows = sold?.rows ?? data.dishes
  const href = (page: number, dishes: number) => pageHref(base, { period, q, page, dishes })
  const exported = (list: string, extra: Record<string, string> = { q }) => pageHref(`/admin/export/${list}`, { period, ...extra })
  return (
    <>
      <PageHead title="Reports" note="Delivered and collected orders." />
      <nav aria-label="Period" className="mb-2 flex gap-1 overflow-x-auto">
        {PERIODS.map((p) => (
          <Link key={p.key} href={`${base}?period=${p.key}`} aria-current={p.key === period ? 'page' : undefined} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${p.key === period ? 'bg-white shadow-sm' : 'text-muted hover:bg-white/60'}`}>{p.label}</Link>
        ))}
      </nav>
      {agency && (
        <ListBar path={base} q={q} placeholder="Restaurant or dish" keep={{ period }}>
          <ExportLink href={exported('orders', {})} label="Orders CSV" />
          <ExportLink href={exported('sales')} label="Restaurants CSV" />
          <ExportLink href={exported('dishes')} label="Dishes CSV" />
        </ListBar>
      )}
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label} className="card"><dt className="text-sm text-muted">{label}</dt><dd className="text-xl font-semibold">{value}</dd></div>
        ))}
      </dl>
      {data.orders === 0 && <p className="card mt-2 text-center text-muted">No delivered orders in this period.</p>}
      <div className={`mt-2 grid items-start gap-2 ${agency ? 'xl:grid-cols-2' : ''}`}>
        {agency && data.restaurants.length > 0 && (
          <section className="card overflow-x-auto">
            <h2 className="font-semibold">By restaurant</h2>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted"><th className={cell}>Restaurant</th><th className={cell}>Orders</th><th className={cell}>Cash taken</th><th className={cell}>Commission</th></tr></thead>
              <tbody>
                {shops.rows.map((r) => <tr key={r.id} className="border-t border-line"><td className={cell}>{r.name}</td><td className={cell}>{r.orders}</td><td className={cell}>{gbp(r.total)}</td><td className={cell}>{gbp(r.commission)}</td></tr>)}
              </tbody>
            </table>
            {shops.total === 0 && <p className="py-2 text-center text-sm text-muted">No restaurant matches.</p>}
            <Pager page={shops.page} pages={shops.pages} total={shops.total} noun="restaurants" href={(n) => href(n, sold?.page ?? 1)} />
          </section>
        )}
        {data.dishes.length > 0 && (
          <section className="card overflow-x-auto">
            <h2 className="font-semibold">Best selling dishes</h2>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted"><th className={cell}>Dish</th><th className={cell}>Sold</th><th className={cell}>Sales before discount</th></tr></thead>
              <tbody>
                {dishRows.map((d) => <tr key={d.name} className="border-t border-line"><td className={cell}>{d.name}</td><td className={cell}>{d.quantity}</td><td className={cell}>{gbp(d.sales)}</td></tr>)}
              </tbody>
            </table>
            {sold && sold.total === 0 && <p className="py-2 text-center text-sm text-muted">No dish matches.</p>}
            {sold && <Pager page={sold.page} pages={sold.pages} total={sold.total} noun="dishes" href={(n) => href(shops.page, n)} />}
          </section>
        )}
      </div>
    </>
  )
}
