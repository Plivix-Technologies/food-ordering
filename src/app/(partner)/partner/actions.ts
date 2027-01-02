'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, orders, restaurants } from '@/db'
import { partnerAuth } from '@/lib/auth'
import { isRejectReason, PREP_TIMES, type Status } from '@/lib/flow'
import { formId, formText } from '@/lib/forms'
import { minutesUntil } from '@/lib/hours'
import { tooMany } from '@/lib/limit'
import { move } from '@/lib/move-order'
import { requirePartner } from '@/lib/partner'
import { signInAs } from '@/lib/sign-in'

export async function signIn(form: FormData): Promise<FormState> {
  const error = await signInAs(partnerAuth, ['restaurant'], form)
  if (error) return { error }
  redirect('/partner')
}

export async function signOut() {
  await partnerAuth.api.signOut({ headers: await headers() })
  redirect('/partner/login')
}

// Asking for the session from an action renews the cookie, so an open order screen stays signed in.
export async function keepSignedIn() {
  await partnerAuth.api.getSession({ headers: await headers() })
}

// Every change below is limited to the signed-in restaurant's own orders.
export async function moveKitchenOrder(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const id = formId(form.get('id'))
  const to = formText(form, 'to', 20) as Status
  const from = formText(form, 'from', 20)
  if (!id) return { error: 'Unknown order.' }
  let extra = {}
  if (to === 'preparing') {
    const prepMinutes = Number(form.get('minutes'))
    if (!PREP_TIMES.includes(prepMinutes)) return { error: 'Choose how long it will take.' }
    extra = { prepMinutes }
  } else if (to === 'cancelled') {
    const cancelReason = formText(form, 'reason', 60)
    // Once accepted, only the agency can cancel.
    if (from !== 'confirmed' || !isRejectReason(cancelReason)) return { error: 'Choose a reason.' }
    extra = { cancelledBy: 'restaurant', cancelReason }
  } else if (to === 'delivered') {
    const [order] = await db.select({ code: orders.deliveryCode }).from(orders).where(and(eq(orders.id, id), eq(orders.restaurantId, restaurant.id)))
    if (order?.code) {
      if (tooMany(`code:${id}`, 10)) return { error: 'Too many wrong codes. Wait a few minutes, or call the agency.' }
      if (formText(form, 'code', 4) !== order.code) return { error: 'That code is not right. Ask the customer again.' }
    }
  } else if (to !== 'ready') return { error: 'Unknown order.' }
  const moved = await move(id, from, to, extra, restaurant.id)
  revalidatePath('/partner/orders')
  return moved ? {} : { error: 'This order was already changed.' }
}

export async function solveKitchenProblem(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const id = formId(form.get('id'))
  if (id) await db.update(orders).set({ problemSolvedAt: new Date() }).where(and(eq(orders.id, id), eq(orders.restaurantId, restaurant.id)))
  revalidatePath('/partner/orders')
  return {}
}

export async function pauseOrders(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const choice = formText(form, 'pause', 10)
  // "Rest of today" lasts until 6 in the morning, so late kitchens are covered.
  const minutes = choice === '30' ? 30 : choice === '60' ? 60 : choice === 'today' ? minutesUntil('06:00') : 0
  await db.update(restaurants).set({ pausedUntil: minutes ? new Date(Date.now() + minutes * 60_000) : null }).where(eq(restaurants.id, restaurant.id))
  revalidatePath('/partner/orders')
  return {}
}
