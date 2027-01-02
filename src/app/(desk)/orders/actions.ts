'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, orders } from '@/db'
import { staffAuth } from '@/lib/auth'
import { canMove, type Status } from '@/lib/flow'
import { formId, formText } from '@/lib/forms'
import { move } from '@/lib/move-order'
import { signInAs } from '@/lib/sign-in'
import { requireStaff } from '@/lib/staff'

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
  const staff = await requireStaff()
  const id = formId(form.get('id'))
  const to = formText(form, 'to', 20) as Status
  const from = formText(form, 'from', 20)
  if (!id || !canMove(from, to)) return { error: 'Unknown order.' }
  const extra = to === 'confirmed' ? { confirmedBy: staff.name } : to === 'cancelled' ? { cancelledBy: 'agency' as const } : {}
  // Only moves the order if it is still where this screen showed it; someone else may have been quicker.
  const moved = await move(id, from, to, extra)
  revalidatePath('/orders')
  return moved ? {} : { error: 'This order was already changed.' }
}

export async function solveProblem(form: FormData): Promise<FormState> {
  await requireStaff()
  const id = formId(form.get('id'))
  if (id) await db.update(orders).set({ problemSolvedAt: new Date() }).where(eq(orders.id, id))
  revalidatePath('/orders')
  return {}
}
