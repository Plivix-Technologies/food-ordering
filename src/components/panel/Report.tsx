import Link from 'next/link'
import { gbp } from '@/lib/money'
import { PERIODS, type salesReport } from '@/lib/report'
import { PageHead } from './Shell'

type Data = Awaited<ReturnType<typeof salesReport>>

/* The same report for both panels. `agency` adds commission and the split by restaurant. */
export function Report({ data, period, base, agency }: { data: Data; period: string; base: string; agency?: boolean }) {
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
  return (
    <>
      <PageHead title="Reports" note="Delivered and collected orders." />
      <nav aria-label="Period" className="mb-2 flex gap-1 overflow-x-auto">
        {PERIODS.map((p) => (
          <Link key={p.key} href={`${base}?period=${p.key}`} aria-current={p.key === period ? 'page' : undefined} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold ${p.key === period ? 'bg-white shadow-sm' : 'text-muted hover:bg-white/60'}`}>{p.label}</Link>
        ))}
      </nav>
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
                {data.restaurants.map((r) => <tr key={r.id} className="border-t border-line"><td className={cell}>{r.name}</td><td className={cell}>{r.orders}</td><td className={cell}>{gbp(r.total)}</td><td className={cell}>{gbp(r.commission)}</td></tr>)}
              </tbody>
            </table>
          </section>
        )}
        {data.dishes.length > 0 && (
          <section className="card overflow-x-auto">
            <h2 className="font-semibold">Best selling dishes</h2>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted"><th className={cell}>Dish</th><th className={cell}>Sold</th><th className={cell}>Sales before discount</th></tr></thead>
              <tbody>
                {data.dishes.map((d) => <tr key={d.name} className="border-t border-line"><td className={cell}>{d.name}</td><td className={cell}>{d.quantity}</td><td className={cell}>{gbp(d.sales)}</td></tr>)}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </>
  )
}
