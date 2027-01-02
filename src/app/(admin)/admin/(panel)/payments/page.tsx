import { ActionForm } from '@/components/panel/ActionForm'
import { ListBar, pageHref, Pager, Tabs } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { TIME_ZONE } from '@/lib/hours'
import { gbp, poundsInput } from '@/lib/money'
import { PAYMENT_TABS, paymentList } from '@/lib/payment-list'
import { requireAdmin } from '@/lib/staff'
import { stripeOn } from '@/lib/stripe'
import { readQuery } from '@/lib/table'
import { refundOrder } from './actions'

const when = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  await requireAdmin()
  const query = await searchParams
  const tab = PAYMENT_TABS.find((t) => t.key === query.tab)?.key ?? 'due'
  const q = readQuery(query.q)
  const list = await paymentList(tab, q, Number(query.page))
  const href = (next: Record<string, string | number>) => pageHref('/admin/payments', { tab, q, ...next })
  return (
    <>
      <PageHead title="Payments and refunds" note={stripeOn() ? 'Refunds are always made by hand.' : 'Card payments are not switched on yet. Orders are paid in cash.'} />
      <Tabs label="Payments" items={PAYMENT_TABS.map((t) => ({ label: t.label, href: href({ tab: t.key }), count: list.counts.get(t.key) ?? 0, on: t.key === tab, alert: t.key !== 'all' }))} />
      <div className="mt-2"><ListBar path="/admin/payments" q={q} placeholder="Order, customer or restaurant" keep={{ tab }} /></div>
      <ul className="card divide-y divide-line !py-0">
        {list.rows.map((o) => {
          const left = o.total - o.refunded
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-semibold">{o.code}, {o.restaurant}</p>
                <p className="text-muted">{o.customerName}, {o.email}. Paid {when.format(o.paidAt!)}.</p>
                {o.status === 'cancelled' && <p className="text-brand">{o.cancelledBy === 'restaurant' ? `Rejected: ${o.cancelReason}` : `Cancelled by the ${o.cancelledBy}`}</p>}
                {o.problem && <p>Problem: {o.problem}</p>}
              </div>
              <p className="text-right font-semibold">{gbp(o.total)}{o.refunded > 0 && <span className="block text-xs font-medium text-muted">{gbp(o.refunded)} refunded</span>}</p>
              {left > 0 && (
                <ActionForm action={refundOrder} confirm={`Send this refund for order ${o.code}? It cannot be undone.`} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input className="input !mt-0 w-24" name="amount" inputMode="decimal" defaultValue={poundsInput(left)} aria-label={`Refund amount for ${o.code}`} />
                  {o.transferred && (o.status === 'cancelled'
                    ? <input type="hidden" name="reverse" value="on" />
                    : <label className="flex items-center gap-1.5"><input type="checkbox" name="reverse" defaultChecked />Take back from restaurant</label>)}
                  {!o.transferred && (o.status === 'cancelled'
                    ? <input type="hidden" name="reverse" value="on" />
                    : <label className="flex items-center gap-1.5"><input type="checkbox" name="reverse" defaultChecked />Restaurant pays it</label>)}
                  <button className="btn">Refund</button>
                </ActionForm>
              )}
            </li>
          )
        })}
        {!list.rows.length && <li className="py-3 text-center text-sm text-muted">Nothing here.</li>}
      </ul>
      <Pager page={list.page} pages={list.pages} total={list.total} href={(page) => href({ page })} />
    </>
  )
}
