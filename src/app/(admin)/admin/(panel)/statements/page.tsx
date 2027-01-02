import { ExportLink } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { WeekNav } from '@/components/panel/WeekNav'
import { gbp } from '@/lib/money'
import { requireAdmin } from '@/lib/staff'
import { readWeek, weekStatements } from '@/lib/statements'

export default async function StatementsPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  await requireAdmin()
  const week = readWeek((await searchParams).week)
  const { restaurants } = await weekStatements(week)
  const cell = 'py-1.5 pr-3'
  return (
    <>
      <PageHead title="Statements" note="Delivered orders from Monday to Sunday, and refunds made that week.">
        <ExportLink href={`/admin/export/statements?week=${week}`} />
      </PageHead>
      <WeekNav base="/admin/statements" week={week} />
      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted">{['Restaurant', 'Orders', 'Order value', 'Commission', 'Refunds', 'Sent by Stripe', 'To settle'].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
          <tbody>
            {restaurants.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className={`${cell} font-medium`}>{r.name}</td><td className={cell}>{r.orders}</td><td className={cell}>{gbp(r.sales)}</td><td className={cell}>{gbp(r.commission)}</td><td className={cell}>{gbp(r.refunded)}</td><td className={cell}>{gbp(r.sentByStripe)}</td>
                <td className={`${cell} font-semibold`}>{r.net > 0 ? `Pay them ${gbp(r.net)}` : r.net < 0 ? `They owe ${gbp(-r.net)}` : 'Nothing'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!restaurants.length && <p className="text-center text-sm text-muted">No delivered orders or refunds this week.</p>}
      </section>
    </>
  )
}
