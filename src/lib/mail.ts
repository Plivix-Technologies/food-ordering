import { eq } from 'drizzle-orm'
import nodemailer from 'nodemailer'
import { db, orders, restaurants } from '../db'
import { getHome } from './data'
import { gbp } from './money'

// Email is on once the server has a mail account: SMTP_URL and MAIL_FROM.
export const mailOn = () => Boolean(process.env.SMTP_URL && process.env.MAIL_FROM)
export const siteUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '')

export async function sendMail(to: string, subject: string, text: string) {
  if (!mailOn() || !to) return false
  try {
    await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to, subject, text })
    return true
  } catch (error) {
    // A mail server being down must never stop an order.
    console.error('Email not sent:', (error as Error).message)
    return false
  }
}

export type OrderEvent = 'placed' | 'preparing' | 'ready' | 'delivered' | 'cancelled' | 'refunded'

async function send(orderId: number, event: OrderEvent, amount = 0) {
  const [row] = await db.select({ order: orders, restaurant: restaurants.name }).from(orders).innerJoin(restaurants, eq(restaurants.id, orders.restaurantId)).where(eq(orders.id, orderId))
  if (!row?.order.email) return
  const { order, restaurant } = row
  const pickUp = order.fulfilment === 'collection'
  const lines: Record<OrderEvent, [string, string]> = {
    placed: ['We have your order', `${restaurant} will accept it shortly. Total ${gbp(order.total)}, ${order.payment === 'card' ? 'paid online' : 'to pay in cash'}.`],
    preparing: ['Your food is being prepared', `${restaurant} has accepted your order.${order.prepMinutes ? ` It expects to take about ${order.prepMinutes} minutes.` : ''}`],
    ready: pickUp ? ['Your order is ready to collect', `Collect it from ${restaurant}.`] : ['Your order is on its way', `${restaurant} has sent it out.`],
    delivered: ['Enjoy your meal', `Your order from ${restaurant} is complete. You can leave a review on the order page.`],
    cancelled: ['Your order was cancelled', `${order.cancelledBy === 'restaurant' ? `${restaurant} could not take it: ${order.cancelReason.toLowerCase()}.` : 'The order is cancelled.'}${order.paidAt ? ' We will arrange your refund.' : ' You have not been charged.'}`],
    refunded: ['Your refund is on its way', `We have refunded ${gbp(amount)}. Your bank usually shows it within 5 to 10 days.`],
  }
  const [title, body] = lines[event]
  const { brandName } = await getHome()
  await sendMail(order.email, `${title} (${order.code})`, `Hello ${order.customerName},\n\n${body}\n\nSee your order: ${siteUrl()}/order/${order.token}\n\n${brandName}`)
}

// Sent in the background, so nobody waits for the mail server.
export function tellCustomer(orderId: number, event: OrderEvent, amount?: number) {
  if (mailOn()) void send(orderId, event, amount).catch((error) => console.error('Email not sent:', error.message))
}
