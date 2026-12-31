import config from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { Check, X } from '@phosphor-icons/react/dist/ssr'
import { RefreshStatus } from '@/components/RefreshStatus'
import { getHome, rs } from '@/lib/data'
import { TIME_ZONE } from '@/lib/hours'

// The link holds a secret token: keep it out of search engines and referrer headers.
export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' }

const steps = [
  ['new', 'Order placed', 'We will call you to confirm it.'],
  ['confirmed', 'Confirmed', 'The restaurant is preparing your food.'],
  ['delivered', 'Delivered', 'Enjoy your meal.'],
] as const

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f-]{36}$/.test(token)) notFound()
  const payload = await getPayload({ config })
  const [found, home] = await Promise.all([payload.find({ collection: 'orders', where: { token: { equals: token } }, depth: 1, limit: 1 }), getHome()])
  const order = found.docs[0]
  if (!order) notFound()

  const restaurant = typeof order.restaurant === 'object' ? order.restaurant : null
  const cancelled = order.status === 'cancelled'
  const at = steps.findIndex(([value]) => value === order.status)
  const placed = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(order.createdAt))

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {order.status !== 'delivered' && !cancelled && <RefreshStatus />}
      <div className="rounded-3xl bg-card p-6 text-center shadow-lg shadow-black/30 sm:p-8">
        <span className={`mx-auto grid size-16 place-items-center rounded-full ${cancelled ? 'bg-card2 text-flame' : 'bg-red text-white'}`}>
          {cancelled ? <X size={32} weight="bold" aria-hidden /> : <Check size={32} weight="bold" aria-hidden />}
        </span>
        <h1 className="mt-4 text-3xl sm:text-4xl">{cancelled ? 'Order cancelled' : order.status === 'new' ? 'Thank you, your order is in' : steps[at][1]}</h1>
        <p className="mt-2 text-fog">Order <strong className="text-snow">{order.code}</strong>, placed {placed}</p>
        {!cancelled && (
          <ol className="mx-auto mt-6 max-w-sm space-y-4 text-left">
            {steps.map(([value, title, text], i) => (
              <li key={value} className={`flex gap-3 ${i <= at ? '' : 'opacity-40'}`}>
                <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${i <= at ? 'bg-leaf text-white' : 'border border-white/40'}`}>{i <= at && <Check size={14} weight="bold" aria-hidden />}</span>
                <span><span className="block font-bold">{title}{i === at && <span className="sr-only"> (current)</span>}</span><span className="text-sm text-fog">{text}</span></span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-6 rounded-3xl bg-card p-6 shadow-lg shadow-black/30">
        <h2 className="text-2xl">{restaurant?.name}</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-2"><span>{i.quantity} × {i.name}</span><span>{rs(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-3">
          <div className="flex justify-between"><dt>Delivery fee</dt><dd>{rs(order.deliveryFee)}</dd></div>
          <div className="flex justify-between text-xl font-extrabold"><dt>Pay in cash</dt><dd>{rs(order.total)}</dd></div>
        </dl>
        <p className="mt-4 text-sm text-fog">Delivering to {order.customerName}, {order.address}{order.area ? `, ${order.area}` : ''}. Phone {order.phone}.</p>
      </div>

      <p className="mt-6 text-center text-fog">
        {home.orderPhone ? <>To change or cancel, call <a href={`tel:${home.orderPhone}`} className="font-bold text-flame">{home.orderPhone}</a>. </> : null}
        <Link href="/" className="font-bold text-flame underline">Back to home</Link>
      </p>
    </div>
  )
}
