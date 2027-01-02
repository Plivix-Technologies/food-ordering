import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { WeekNav } from '@/components/panel/WeekNav'
import { TIME_ZONE } from '@/lib/hours'
import { gbp } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { readWeek, weekStatements } from '@/lib/statements'
import { canReceive, stripeOn } from '@/lib/stripe'
import { connectStripe } from './actions'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' })

export default async function StatementsPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { restaurant } = await requirePartner()
  const week = readWeek((await searchParams).week)
  const data = await weekStatements(week, restaurant.id)
  const s = data.restaurants[0]
  const ready = stripeOn() ? await canReceive(restaurant.stripeAccountId).catch(() => false) : false
  const stats: [string, string][] = [
    ['Orders', String(s.orders)],
    ['Order value', gbp(s.sales)],
    ['Commission', gbp(s.commission)],
    ['Your card fees', gbp(s.cardFees)],
    ['Refunds', gbp(s.refunded)],
    ['Sent by Stripe', gbp(s.sentByStripe)],
    [s.net < 0 ? 'You owe the agency' : 'The agency pays you', gbp(Math.abs(s.net))],
  ]
  const cell = 'py-1.5 pr-3'
  return (
    <>
      <PageHead title="Statements" note="Delivered orders from Monday to Sunday." />
      <WeekNav base="/partner/statements" week={week} />
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {stats.map(([label, value]) => <div key={label} className="card"><dt className="text-sm text-muted">{label}</dt><dd className="text-xl font-semibold">{value}</dd></div>)}
      </dl>
      {data.orders.length > 0 && (
        <section className="card mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted">{['Order', 'Delivered', 'Paid by', 'Total', 'Commission', 'Card fee'].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} className="border-t border-line"><td className={cell}>{o.code}</td><td className={cell}>{when.format(o.deliveredAt!)}</td><td className={cell}>{o.payment === 'card' ? 'Card' : 'Cash'}</td><td className={cell}>{gbp(o.total)}</td><td className={cell}>{gbp(o.commission)}</td><td className={cell}>{gbp(o.restaurantFee)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {stripeOn() && (
        <ActionForm action={connectStripe} className="card mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">{ready ? 'Your Stripe account is connected. Your share of each card order goes to it.' : 'Connect a Stripe account to receive your share of card orders automatically.'}</p>
          <button className="btn btn-brand">{ready ? 'Update Stripe details' : 'Connect Stripe'}</button>
        </ActionForm>
      )}
    </>
  )
}
