import { and, eq, sql } from 'drizzle-orm'
import { db, orders, refunds, restaurants } from '../db'
import { getAgreement, signaturesFor } from './agreement-data'
import { siteUrl, tellCustomer } from './mail'
import { splitPayment } from './pay'
import { canReceive, stripe } from './stripe'

type Session = { id: string; url?: string; status?: string; payment_status?: string; amount_total?: number; payment_intent?: string; client_reference_id?: string }

// Moves a paid order into the queue. Safe to call twice: only an unpaid order moves.
export async function markPaid(session: Session) {
  const token = session.client_reference_id
  if (!token || session.payment_status !== 'paid') return false
  const [order] = await db.select().from(orders).where(eq(orders.token, token))
  if (!order || session.amount_total !== order.total) return false
  const done = await db
    .update(orders)
    // The five minutes the agency has start now, not when the form was sent.
    .set({ status: 'new', paidAt: new Date(), createdAt: new Date(), stripeSession: session.id, stripePayment: session.payment_intent ?? '' })
    .where(and(eq(orders.id, order.id), eq(orders.status, 'unpaid')))
    .returning({ id: orders.id })
  if (done.length) tellCustomer(order.id, 'placed')
  return done.length > 0
}

/* A Stripe payment page for one unpaid order, or '' when it turns out to be paid already. */
export async function paymentPage(orderId: number) {
  const [row] = await db.select({ order: orders, restaurant: restaurants }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(eq(orders.id, orderId))
  if (!row || row.order.status !== 'unpaid') return ''
  const { order, restaurant } = row

  // One open payment page at a time, so an order cannot be paid twice.
  if (order.stripeSession) {
    const old = await stripe<Session>(`checkout/sessions/${order.stripeSession}`)
    if (old.payment_status === 'paid') {
      await markPaid(old)
      return ''
    }
    if (old.status === 'open') await stripe(`checkout/sessions/${old.id}/expire`, {})
  }

  const [signed, doc] = await Promise.all([signaturesFor(restaurant.id), getAgreement()])
  const split = splitPayment(order.total, order.commission, signed[0]?.cardFeeShare ?? doc.cardFeeShare)
  const transfer = await canReceive(restaurant.stripeAccountId)
  const back = `${siteUrl()}/order/${order.token}`
  const session = await stripe<Session>('checkout/sessions', {
    mode: 'payment',
    client_reference_id: order.token,
    customer_email: order.email,
    'line_items[0][quantity]': 1,
    'line_items[0][price_data][currency]': 'gbp',
    'line_items[0][price_data][unit_amount]': order.total,
    'line_items[0][price_data][product_data][name]': `Order ${order.code} from ${restaurant.name}`,
    success_url: `${back}?session={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    ...(transfer ? { 'payment_intent_data[application_fee_amount]': split.applicationFee, 'payment_intent_data[transfer_data][destination]': restaurant.stripeAccountId } : {}),
  })
  await db.update(orders).set({ stripeSession: session.id, transferred: transfer, cardFee: split.cardFee, restaurantFee: split.restaurantFee }).where(eq(orders.id, order.id))
  return session.url ?? ''
}

// The customer came back from Stripe before its message arrived.
export async function checkReturn(sessionId: string) {
  if (!/^cs_\w{1,200}$/.test(sessionId)) return
  try {
    await markPaid(await stripe<Session>(`checkout/sessions/${sessionId}`))
  } catch (error) {
    console.error('Payment check failed:', (error as Error).message)
  }
}

/* A refund made by hand by an administrator. Returns what went wrong, or null. */
export async function refund(orderId: number, amount: number, reverse: boolean, by: string): Promise<string | null> {
  try {
    const error = await db.transaction(async (tx) => {
      // Locked, so two people cannot refund the same money.
      const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update')
      if (!order || !order.paidAt || !order.stripePayment) return 'This order was not paid online.'
      if (amount < 1 || amount > order.total - order.refunded) return 'The amount is more than what is left to refund.'
      const back = await stripe(
        'refunds',
        { payment_intent: order.stripePayment, amount, ...(order.transferred && reverse ? { reverse_transfer: true, refund_application_fee: true } : {}) },
        `refund-${order.id}-${order.refunded}-${amount}`,
      )
      await tx.insert(refunds).values({ orderId, amount, reverse, byName: by, stripeId: String(back.id ?? '') })
      await tx.update(orders).set({ refunded: sql`${orders.refunded} + ${amount}` }).where(eq(orders.id, orderId))
      return null
    })
    if (!error) tellCustomer(orderId, 'refunded', amount)
    return error
  } catch (error) {
    return (error as Error).message
  }
}
