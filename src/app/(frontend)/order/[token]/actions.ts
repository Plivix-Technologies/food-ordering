'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, orders, reviews } from '@/db'
import { formText } from '@/lib/forms'
import { tellCustomer } from '@/lib/mail'
import { paymentPage } from '@/lib/payments'

/* Only someone holding the order's secret link can review it, once, after the food has arrived. */
export async function submitReview(input: unknown): Promise<{ error?: string }> {
  const { token, rating, comment } = (input ?? {}) as { token?: unknown; rating?: unknown; comment?: unknown }
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/.test(token) || !Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5) return { error: 'Choose 1 to 5 stars.' }
  const [order] = await db.select({ id: orders.id, restaurantId: orders.restaurantId, status: orders.status }).from(orders).where(eq(orders.token, token))
  if (!order || order.status !== 'delivered') return { error: 'You can review an order after it arrives.' }
  await db
    .insert(reviews)
    .values({ orderId: order.id, restaurantId: order.restaurantId, rating: rating as number, comment: typeof comment === 'string' ? comment.trim().slice(0, 300) : '' })
    .onConflictDoNothing()
  revalidatePath(`/order/${token}`)
  return {}
}

// The secret token in the link is what proves this is the customer's order.
export async function cancelOrder(form: FormData): Promise<FormState> {
  const token = formText(form, 'token', 36)
  // The status is checked in the same statement, so an order the restaurant has just accepted stays.
  const done = await db.update(orders).set({ status: 'cancelled', cancelledBy: 'customer' }).where(and(eq(orders.token, token), inArray(orders.status, ['new', 'confirmed']))).returning({ id: orders.id })
  if (done.length) tellCustomer(done[0].id, 'cancelled')
  revalidatePath(`/order/${token}`)
  return done.length ? {} : { error: 'The restaurant has already started on your order, so it can no longer be cancelled here.' }
}

export async function reportProblem(form: FormData): Promise<FormState> {
  const token = formText(form, 'token', 36)
  const problem = formText(form, 'problem', 500)
  if (problem.length < 5) return { error: 'Tell us what went wrong.' }
  await db.update(orders).set({ problem, problemAt: new Date(), problemSolvedAt: null }).where(eq(orders.token, token))
  revalidatePath(`/order/${token}`)
  return {}
}

export async function payNow(form: FormData) {
  const token = formText(form, 'token', 36)
  const [order] = await db.select({ id: orders.id }).from(orders).where(eq(orders.token, token))
  if (!order) return
  const url = await paymentPage(order.id).catch((error) => {
    console.error('Payment page failed:', (error as Error).message)
    return ''
  })
  redirect(url || `/order/${encodeURIComponent(token)}`)
}
