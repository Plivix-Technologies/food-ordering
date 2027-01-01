'use server'

import { and, asc, eq, max } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/panel/ActionForm'
import { categories, db, dishes } from '@/db'
import { ALLERGENS } from '@/lib/allergens'
import { parsePounds } from '@/lib/money'
import { parseOptionLines } from '@/lib/order'
import { requirePartner } from '@/lib/partner'
import { saveImage } from '@/lib/upload'

/* Every query here is limited to the signed-in restaurant; ids from the browser are never trusted alone. */

const id = (value: FormDataEntryValue | null) => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n <= 2_147_483_647 ? n : 0
}
const text = (form: FormData, key: string, limit: number) => String(form.get(key) ?? '').trim().slice(0, limit)
const done = (ok: string): FormState => {
  revalidatePath('/partner/menu')
  return { ok }
}

export async function addCategory(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const name = text(form, 'name', 60)
  if (!name) return { error: 'Enter a name for the category.' }
  const [last] = await db.select({ sort: max(categories.sort) }).from(categories).where(eq(categories.restaurantId, restaurant.id))
  await db.insert(categories).values({ restaurantId: restaurant.id, name, sort: (last?.sort ?? 0) + 1 })
  return done('Category added.')
}

export async function editCategory(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const mine = and(eq(categories.id, id(form.get('id'))), eq(categories.restaurantId, restaurant.id))
  const intent = form.get('intent')
  if (intent === 'delete') {
    await db.delete(categories).where(mine)
    return done('Category deleted.')
  }
  if (intent === 'up') {
    const all = await db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(asc(categories.sort), asc(categories.id))
    const at = all.findIndex((c) => c.id === id(form.get('id')))
    if (at > 0) {
      ;[all[at - 1], all[at]] = [all[at], all[at - 1]]
      for (const [sort, c] of all.entries()) await db.update(categories).set({ sort }).where(eq(categories.id, c.id))
    }
    return done('Moved up.')
  }
  const name = text(form, 'name', 60)
  if (!name) return { error: 'Enter a name for the category.' }
  await db.update(categories).set({ name }).where(mine)
  return done('Saved.')
}

export async function toggleDish(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  await db.update(dishes).set({ available: form.get('available') === 'true' }).where(and(eq(dishes.id, id(form.get('id'))), eq(dishes.restaurantId, restaurant.id)))
  revalidatePath('/partner/menu')
  return {}
}

export async function saveDish(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  const dishId = id(form.get('id'))
  const name = text(form, 'name', 80)
  if (!name) return { error: 'Enter the name of the dish.' }
  const sizes = parseOptionLines(text(form, 'sizes', 2000))
  const extras = parseOptionLines(text(form, 'extras', 2000))
  if (!sizes || !extras) return { error: 'Write each size or extra on its own line with its price, for example: Large 9.50. Do not repeat a name.' }
  // With sizes, the dish shows the cheapest one.
  const price = sizes.length ? Math.min(...sizes.map((s) => s.price)) : parsePounds(form.get('price'))
  if (price === null) return { error: 'Enter the price in pounds, for example 4.50.' }
  const allergens = ALLERGENS.filter((a) => form.getAll('allergen').includes(a))
  const [category] = await db.select().from(categories).where(and(eq(categories.id, id(form.get('categoryId'))), eq(categories.restaurantId, restaurant.id)))
  if (!category) return { error: 'Choose a category.' }

  let image: string | null
  try {
    image = await saveImage(form.get('image'))
  } catch (error) {
    return { error: (error as Error).message }
  }
  const values = {
    name,
    price,
    options: { sizes, extras },
    allergens,
    categoryId: category.id,
    description: text(form, 'description', 300),
    available: form.get('available') === 'on',
    ...(image ? { image } : form.get('removeImage') === 'on' ? { image: null } : {}),
  }
  if (dishId) await db.update(dishes).set(values).where(and(eq(dishes.id, dishId), eq(dishes.restaurantId, restaurant.id)))
  else await db.insert(dishes).values({ ...values, restaurantId: restaurant.id })
  revalidatePath('/partner/menu')
  redirect('/partner/menu')
}

export async function deleteDish(form: FormData): Promise<FormState> {
  const { restaurant } = await requirePartner()
  await db.delete(dishes).where(and(eq(dishes.id, id(form.get('id'))), eq(dishes.restaurantId, restaurant.id)))
  revalidatePath('/partner/menu')
  redirect('/partner/menu')
}
