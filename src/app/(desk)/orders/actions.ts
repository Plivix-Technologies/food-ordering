'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { categories, db, dishes, orders, restaurants } from '@/db'
import { staffAuth } from '@/lib/auth'
import { canMove, type Status } from '@/lib/flow'
import { formId, formText } from '@/lib/forms'
import { priceOrder, readCustomer, readFulfilment, rulesFor } from '@/lib/order'
import { saveOrder } from '@/lib/save-order'
import { signInAs } from '@/lib/sign-in'
import { getStaff, requireStaff } from '@/lib/staff'

export async function signIn(form: FormData): Promise<FormState> {
  const error = await signInAs(staffAuth, ['admin', 'agent'], form)
  if (error) return { error }
  redirect('/orders')
}

export async function signOut() {
  await staffAuth.api.signOut({ headers: await headers() })
  redirect('/orders/login')
}

// Asking for the session from an action renews the cookie, so an open desk stays signed in.
export async function keepSignedIn() {
  await staffAuth.api.getSession({ headers: await headers() })
}

export async function moveOrder(form: FormData): Promise<FormState> {
  await requireStaff()
  const id = formId(form.get('id'))
  const to = formText(form, 'to', 20) as Status
  const from = formText(form, 'from', 20)
  if (!id || !canMove(from, to)) return { error: 'Unknown order.' }
  const stamp = to === 'confirmed' ? { confirmedAt: new Date() } : to === 'delivered' ? { deliveredAt: new Date() } : {}
  // Only moves the order if it is still where this screen showed it; someone else may have been quicker.
  const moved = await db.update(orders).set({ status: to, ...stamp }).where(and(eq(orders.id, id), eq(orders.status, from as Status))).returning({ id: orders.id })
  revalidatePath('/orders')
  return moved.length ? {} : { error: 'This order was already changed.' }
}

export async function placeCallOrder(input: unknown): Promise<{ code: string } | { error: string }> {
  if (!(await getStaff())) return { error: 'Sign in again.' }
  const data = (input ?? {}) as Record<string, unknown>
  const restaurantId = Number(data.restaurantId)
  const requestId = typeof data.requestId === 'string' && /^[\w-]{16,64}$/.test(data.requestId) ? data.requestId : ''
  if (!Number.isInteger(restaurantId) || restaurantId < 1 || restaurantId > 2_147_483_647 || !requestId) return { error: 'Reload the page and try again.' }

  const fulfilment = readFulfilment(data.fulfilment)
  const read = readCustomer(data.customer, fulfilment)
  if ('error' in read) return { error: read.error }

  const wantedAt = typeof data.wantedAt === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(data.wantedAt) ? data.wantedAt : ''
  const saved = async () => (await db.select({ code: orders.code }).from(orders).where(eq(orders.requestId, requestId)))[0]
  const existing = await saved()
  if (existing) return { code: existing.code }

  const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, restaurantId))
  if (!restaurant) return { error: 'Choose a restaurant.' }
  if (fulfilment === 'collection' && !restaurant.collection) return { error: 'This restaurant does not offer collection.' }
  const menu = await db
    .select({ id: dishes.id, name: dishes.name, price: dishes.price, available: dishes.available, options: dishes.options })
    .from(dishes)
    .innerJoin(categories, eq(dishes.categoryId, categories.id))
    .where(eq(dishes.restaurantId, restaurant.id))
  // The agent may take an order below the minimum; the restaurant decides that on the phone.
  const priced = priceOrder(menu, data.lines, { ...rulesFor(restaurant, fulfilment), minimumOrder: 0 })
  if ('error' in priced) return { error: priced.error }
  if (priced.total !== data.expectedTotal) return { error: 'Prices changed. Reload the page and check the total.' }

  try {
    const order = await saveOrder({ restaurant, customer: read.customer, priced, source: 'call', fulfilment, requestId, wantedAt })
    revalidatePath('/orders')
    return { code: order.code }
  } catch (error) {
    // The same request arriving twice at once: the first one saved it.
    const twin = await saved()
    if (twin) return { code: twin.code }
    throw error
  }
}
