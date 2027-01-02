'use server'

import { and, count, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { db, orders, restaurants, signatures, user } from '@/db'
import { formId, formText } from '@/lib/forms'
import { parsePounds } from '@/lib/money'
import { saveDetails } from '@/lib/restaurant-details'
import { slugify } from '@/lib/slug'
import { requireAdmin } from '@/lib/staff'
import { createUser, setPassword } from '@/lib/users'

export async function addRestaurant(form: FormData): Promise<FormState> {
  await requireAdmin()
  const name = formText(form, 'name', 80)
  const slug = slugify(name)
  if (!slug) return { error: 'Enter the restaurant name.' }
  if ((await db.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.slug, slug))).length) return { error: 'A restaurant with this name already exists.' }
  // Hidden until its details and menu are ready.
  const [row] = await db.insert(restaurants).values({ name, slug, published: false }).returning()
  redirect(`/admin/restaurants/${row.id}`)
}

// The part only the agency may change: name, visibility and commission.
export async function saveAgencySettings(form: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formId(form.get('id'))
  const name = formText(form, 'name', 80)
  if (!name) return { error: 'Enter the restaurant name.' }
  const type = form.get('commissionType') === 'fixed' ? 'fixed' : 'percent'
  const raw = formText(form, 'commissionValue', 10) || '0'
  // 12.5 percent is stored as 1250; 1.50 pounds as 150 pence. Both read the same way.
  const value = parsePounds(raw)
  if (value === null || (type === 'percent' && value > 10_000)) return { error: type === 'percent' ? 'Commission is a percentage from 0 to 100.' : 'Enter the commission in pounds, for example 1.50.' }
  const waiting = await db.transaction(async (tx) => {
    const [r] = await tx.select().from(restaurants).where(eq(restaurants.id, id)).for('update')
    if (!r) return false
    const [signed] = await tx.select({ id: signatures.id }).from(signatures).where(eq(signatures.restaurantId, id)).limit(1)
    // After a signature, a new commission waits until the restaurant signs for it.
    const wait = Boolean(signed) && (type !== r.commissionType || value !== r.commissionValue)
    await tx.update(restaurants).set({
      name,
      published: form.get('published') === 'on',
      featured: form.get('featured') === 'on',
      ...(wait
        ? { pendingCommissionType: type, pendingCommissionValue: value }
        : { commissionType: type, commissionValue: value, pendingCommissionType: null, pendingCommissionValue: null }),
    }).where(eq(restaurants.id, id))
    return wait
  })
  revalidatePath('/admin', 'layout')
  return { ok: waiting ? 'Saved. The new commission starts when the restaurant signs for it.' : 'Saved.' }
}

export async function saveRestaurantDetails(form: FormData): Promise<FormState> {
  await requireAdmin()
  const error = await saveDetails(formId(form.get('id')), form)
  if (error) return { error }
  revalidatePath('/admin', 'layout')
  return { ok: 'Saved.' }
}

export async function deleteRestaurant(form: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formId(form.get('id'))
  const [used] = await db.select({ n: count() }).from(orders).where(eq(orders.restaurantId, id))
  if (used.n) return { error: 'This restaurant has orders, so its record must stay. Untick "Show on website" to hide it.' }
  await db.delete(user).where(and(eq(user.restaurantId, id), eq(user.role, 'restaurant')))
  await db.delete(restaurants).where(eq(restaurants.id, id))
  redirect('/admin/restaurants')
}

export async function addLogin(form: FormData): Promise<FormState> {
  await requireAdmin()
  const id = formId(form.get('id'))
  const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, id))
  const email = formText(form, 'email', 120)
  if (!restaurant || !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a valid email address.' }
  try {
    await createUser({ email, name: formText(form, 'name', 80) || restaurant.name, password: String(form.get('password') ?? ''), role: 'restaurant', restaurantId: id })
  } catch (error) {
    return { error: (error as Error).message }
  }
  revalidatePath('/admin', 'layout')
  return { ok: 'Login created. Give the restaurant this email and password.' }
}

export async function manageLogin(form: FormData): Promise<FormState> {
  await requireAdmin()
  const userId = formText(form, 'userId', 64)
  const [account] = await db.select().from(user).where(and(eq(user.id, userId), eq(user.role, 'restaurant')))
  if (!account) return { error: 'This login no longer exists.' }
  if (form.get('intent') === 'remove') {
    await db.delete(user).where(eq(user.id, account.id))
    revalidatePath('/admin', 'layout')
    return { ok: 'Login removed.' }
  }
  try {
    await setPassword(account.id, String(form.get('password') ?? ''))
  } catch (error) {
    return { error: (error as Error).message }
  }
  return { ok: 'Password changed.' }
}
