import { eq } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, CreditCard, X } from '@phosphor-icons/react/dist/ssr'
import { ActionForm } from '@/components/panel/ActionForm'
import { OrderAgain } from '@/components/OrderAgain'
import { PaidCart } from '@/components/PaidCart'
import { RefreshStatus } from '@/components/RefreshStatus'
import { ReviewForm } from '@/components/ReviewForm'
import { Stars } from '@/components/Stars'
import { db, orders, restaurants, reviews } from '@/db'
import { customerCanCancel, isFinished } from '@/lib/flow'
import { getHome } from '@/lib/data'
import { gbp } from '@/lib/money'
import { TIME_ZONE } from '@/lib/hours'
import { checkReturn } from '@/lib/payments'
import { cancelOrder, payNow, reportProblem } from './actions'

// The link holds a secret token: keep it out of search engines and referrer headers.
export const metadata: Metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' }

const stepsFor = (pickUp: boolean, minutes: number | null) =>
  [
    ['new', 'Order placed', 'Waiting to be confirmed.'],
    ['confirmed', 'Sent to the restaurant', 'Waiting for the restaurant to accept it.'],
    ['preparing', 'Preparing', minutes ? `The restaurant expects it to take about ${minutes} minutes.` : 'The restaurant is preparing your food.'],
    ['ready', pickUp ? 'Ready to collect' : 'On the way', pickUp ? 'Your food is waiting for you.' : 'Your food is on its way.'],
    ['delivered', pickUp ? 'Collected' : 'Delivered', 'Enjoy your meal.'],
  ] as const

export default async function OrderPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ session?: string }> }) {
  const { token } = await params
  const { session } = await searchParams
  if (!/^[0-9a-f-]{36}$/.test(token)) notFound()
  // Back from Stripe: confirm the payment now, in case its own message is still on the way.
  if (session) await checkReturn(session)
  const [[found], home] = await Promise.all([
    db.select({ order: orders, restaurant: restaurants.name, slug: restaurants.slug, address: restaurants.address }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(eq(orders.token, token)),
    getHome(),
  ])
  if (!found) notFound()
  const { order } = found
  const [review] = await db.select({ rating: reviews.rating }).from(reviews).where(eq(reviews.orderId, order.id))
  const pickUp = order.fulfilment === 'collection'
  const steps = stepsFor(pickUp, order.prepMinutes)

  const cancelled = order.status === 'cancelled'
  const card = order.payment === 'card'
  const unpaid = order.status === 'unpaid'
  const at = steps.findIndex(([value]) => value === order.status)
  const placed = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(order.createdAt)

  return (
    <div className="mx-auto max-w-xl px-4 pb-6 pt-2 sm:px-6">
      {!isFinished(order.status) && <RefreshStatus />}
      {order.paidAt && <PaidCart token={token} />}
      <div className="rounded-2xl bg-card p-4 text-center">
        <span className={`mx-auto grid size-11 place-items-center rounded-full ${cancelled ? 'bg-card2 text-flame' : 'bg-red text-white'}`}>
          {cancelled ? <X size={22} weight="bold" aria-hidden /> : unpaid ? <CreditCard size={22} weight="bold" aria-hidden /> : <Check size={22} weight="bold" aria-hidden />}
        </span>
        <h1 className="mt-2 text-2xl">{cancelled ? 'Order cancelled' : unpaid ? 'Payment needed' : order.status === 'new' ? 'Thank you, your order is in' : steps[at][1]}</h1>
        <p className="text-sm text-fog">Order <strong className="text-snow">{order.code}</strong>, placed {placed}</p>
        {cancelled && order.cancelledBy === 'restaurant' && <p className="mt-1 text-sm">The restaurant could not take this order: {order.cancelReason.toLowerCase()}. {order.paidAt ? 'We will arrange your refund.' : 'You have not been charged.'}</p>}
        {cancelled && order.cancelledBy !== 'restaurant' && order.paidAt && <p className="mt-1 text-sm">We will arrange your refund.</p>}
        {unpaid && (
          <form action={payNow} className="mt-2">
            <input type="hidden" name="token" value={token} />
            <p className="text-sm text-fog">Your order is sent to the restaurant once you pay.</p>
            <button className="mt-2 rounded-full bg-red px-5 py-2 font-extrabold text-white hover:bg-red-deep">Pay {gbp(order.total)}</button>
          </form>
        )}
        {order.refunded > 0 && <p className="mt-1 text-sm font-bold">Refunded {gbp(order.refunded)}.</p>}
        {!isFinished(order.status) && order.deliveryCode && (
          <p className="mx-auto mt-3 max-w-sm rounded-xl bg-card2 px-3 py-2 text-sm">Your code is <strong className="text-xl tracking-widest">{order.deliveryCode}</strong><span className="block text-fog">Give it to the {pickUp ? 'restaurant when you collect' : 'driver when your food arrives'}.</span></p>
        )}
        {!cancelled && !unpaid && (
          <ol className="mx-auto mt-3 max-w-sm space-y-2 text-left">
            {steps.map(([value, title, text], i) => (
              <li key={value} className={`flex gap-3 ${i <= at ? '' : 'opacity-40'}`}>
                <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${i <= at ? 'bg-leaf text-white' : 'border border-white/40'}`}>{i <= at && <Check size={14} weight="bold" aria-hidden />}</span>
                <span><span className="block font-bold">{title}{i === at && <span className="sr-only"> (current)</span>}</span><span className="text-sm text-fog">{text}</span></span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-3 rounded-2xl bg-card p-4">
        <h2 className="text-xl">{found.restaurant}</h2>
        <ul className="mt-1 divide-y divide-white/10 text-sm">
          {order.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 py-1"><span>{i.quantity} × {i.name}{i.options ? <span className="block text-xs text-fog">{i.options}</span> : null}</span><span>{gbp(i.price * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-white/10 pt-2">
          {order.discount > 0 && <div className="flex justify-between text-sm text-flame"><dt>Offer discount</dt><dd>-{gbp(order.discount)}</dd></div>}
          {!pickUp && <div className="flex justify-between text-sm"><dt>Delivery fee</dt><dd>{gbp(order.deliveryFee)}</dd></div>}
          <div className="flex justify-between text-lg font-extrabold"><dt>{card ? (order.paidAt ? 'Paid by card' : 'To pay by card') : pickUp ? 'Pay on collection' : 'Pay in cash'}</dt><dd>{gbp(order.total)}</dd></div>
        </dl>
        {order.wantedAt && <p className="mt-2 text-sm font-bold">{pickUp ? 'Collection' : 'Delivery'} wanted at {order.wantedAt}</p>}
        <p className="mt-2 text-sm text-fog">
          {pickUp
            ? `Collect from ${[found.restaurant, found.address].filter(Boolean).join(', ')}. Name ${order.customerName}, phone ${order.phone}.`
            : `Delivering to ${order.customerName}, ${order.address}, ${order.postcode}. Phone ${order.phone}.`}
        </p>
      </div>

      {order.status === 'delivered' && (
        <div className="mt-3 rounded-2xl bg-card p-4">
          {review ? <p className="text-sm">Thank you for your review. <Stars rating={review.rating} /></p> : <ReviewForm token={token} />}
        </div>
      )}
      {customerCanCancel(order.status) && (
        <ActionForm action={cancelOrder} confirm="Cancel this order?" className="mt-3 text-center">
          <input type="hidden" name="token" value={token} />
          <button className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:border-white">Cancel order</button>
        </ActionForm>
      )}

      {order.status !== 'new' && !unpaid && !cancelled && (
        <div className="mt-3 rounded-2xl bg-card p-4 text-sm">
          {order.problem && !order.problemSolvedAt ? (
            <p>Thank you. We have your report and will be in touch.</p>
          ) : (
            <details>
              <summary className="cursor-pointer font-bold">Report a problem</summary>
              <ActionForm action={reportProblem} className="mt-2 grid gap-2">
                <input type="hidden" name="token" value={token} />
                <textarea name="problem" required rows={3} maxLength={500} aria-label="What went wrong?" placeholder="What went wrong?" className="w-full rounded-xl border border-white/10 bg-card2 px-3 py-2 outline-none focus:border-white" />
                <button className="rounded-full bg-red px-4 py-2 font-bold text-white hover:bg-red-deep">Send</button>
              </ActionForm>
            </details>
          )}
        </div>
      )}

      <div className="mt-3 text-center">
        <OrderAgain slug={found.slug} />
      </div>

      <p className="mt-3 text-center text-sm text-fog">
        {home.orderPhone ? <>Need help? Call <a href={`tel:${home.orderPhone}`} className="font-bold text-flame">{home.orderPhone}</a>. </> : null}
        <Link href="/" className="font-bold text-flame underline">Back to home</Link>
      </p>
    </div>
  )
}
