/* Money rules for card payments and statements. Pure, so they can be tested. All amounts are pence. */
import { createHmac, timingSafeEqual } from 'node:crypto'

// Stripe's price for a standard UK card: 1.5% + 20p. Other cards cost more; the agency carries the difference.
export const cardFeeFor = (total: number) => Math.round(total * 0.015) + 20

export function splitPayment(total: number, commission: number, restaurantPercent: number) {
  const cardFee = cardFeeFor(total)
  const restaurantFee = Math.round((cardFee * restaurantPercent) / 100)
  const restaurantAmount = total - commission - restaurantFee
  return { cardFee, restaurantFee, restaurantAmount, agencyAmount: total - restaurantAmount - cardFee, applicationFee: total - restaurantAmount }
}

export type StatementOrder = { payment: 'cash' | 'card'; total: number; commission: number; restaurantFee: number; transferred: boolean }
export type StatementRefund = { amount: number; reverse: boolean; total: number; commission: number; restaurantFee: number; transferred: boolean; delivered: boolean }

/*
 * One restaurant's week. Card money Stripe did not send straight to the restaurant is paid by the agency;
 * on cash orders the restaurant holds the money and owes the commission.
 */
export function statement(orders: StatementOrder[], refunds: StatementRefund[]) {
  const s = { orders: orders.length, sales: 0, commission: 0, cardFees: 0, sentByStripe: 0, due: 0, owed: 0, refunded: 0 }
  for (const o of orders) {
    s.sales += o.total
    s.commission += o.commission
    if (o.payment === 'cash') s.owed += o.commission
    else {
      s.cardFees += o.restaurantFee
      s[o.transferred ? 'sentByStripe' : 'due'] += o.total - o.commission - o.restaurantFee
    }
  }
  for (const r of refunds) {
    s.refunded += r.amount
    // A cancelled order was never counted, so taking its money back changes nothing here.
    if (!r.reverse || !r.delivered) continue
    s[r.transferred ? 'sentByStripe' : 'due'] -= Math.round((r.amount * (r.total - r.commission - r.restaurantFee)) / r.total)
  }
  return { ...s, net: s.due - s.owed }
}

// The Monday of the week holding `day` ('YYYY-MM-DD'), moved by a number of weeks.
export function mondayOf(day: string, weeks = 0) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7) + weeks * 7)
  return date.toISOString().slice(0, 10)
}

// Checks Stripe's signature header (scheme v1) and that the message is less than five minutes old.
export function signedByStripe(body: string, header: string, secret: string, now = Date.now()) {
  const parts = header.split(',').map((p) => p.split('='))
  const time = parts.find(([k]) => k === 't')?.[1]
  if (!secret || !time || Math.abs(now / 1000 - Number(time)) > 300) return false
  const expected = Buffer.from(createHmac('sha256', secret).update(`${time}.${body}`).digest('hex'))
  return parts.some(([k, v]) => k === 'v1' && v?.length === expected.length && timingSafeEqual(Buffer.from(v), expected))
}
