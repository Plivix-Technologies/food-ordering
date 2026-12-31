import { asc, eq } from 'drizzle-orm'
import { cache } from 'react'
import { categories, cuisines, db, dishes, restaurantCuisines, restaurants, settings } from '../db'

/* What the public website may see. Commission and the restaurant's phone never leave this file. */

export const picture = (file: string | null | undefined, alt = '') => (file ? { src: `/media/${file}`, alt } : null)

export const getHome = cache(async () => {
  const [row] = await db.select().from(settings).limit(1)
  return (
    row ?? {
      brandName: 'Dastarkhwan', headline: 'Good food, delivered to your door', intro: '', bannerImage: null,
      promoTitle: '', promoText: '', promoImage: null, orderPhone: '',
    }
  )
})

export const getCuisines = () => db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name))

export const getRestaurants = cache(async () => {
  const [rows, links] = await Promise.all([
    db.select().from(restaurants).where(eq(restaurants.published, true)).orderBy(asc(restaurants.name)),
    db.select({ restaurantId: restaurantCuisines.restaurantId, name: cuisines.name, slug: cuisines.slug })
      .from(restaurantCuisines)
      .innerJoin(cuisines, eq(cuisines.id, restaurantCuisines.cuisineId))
      .orderBy(asc(cuisines.sort)),
  ])
  return rows.map(({ commissionType, commissionValue, phone, ...r }) => ({
    ...r,
    cover: picture(r.cover, r.name),
    cuisines: links.filter((l) => l.restaurantId === r.id),
  }))
})

export type PublicRestaurant = Awaited<ReturnType<typeof getRestaurants>>[number]

export async function getMenu(slug: string) {
  const restaurant = (await getRestaurants()).find((r) => r.slug === slug)
  if (!restaurant) return null
  const [groups, items] = await Promise.all([
    db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(asc(categories.sort), asc(categories.id)),
    db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)).orderBy(asc(dishes.createdAt), asc(dishes.id)),
  ])
  return {
    restaurant,
    sections: groups
      .map((c) => ({ id: c.id, name: c.name, items: items.filter((i) => i.categoryId === c.id).map((i) => ({ ...i, image: picture(i.image, i.name) })) }))
      .filter((s) => s.items.length > 0),
  }
}

// Available dishes, taken in turn from each restaurant so one menu does not fill the first row.
export async function getDishes() {
  const [rows, live] = await Promise.all([
    db.select({ dish: dishes, category: categories.name }).from(dishes)
      .innerJoin(categories, eq(categories.id, dishes.categoryId))
      .where(eq(dishes.available, true))
      .orderBy(asc(dishes.createdAt), asc(dishes.id)),
    getRestaurants(),
  ])
  const groups = live.map((restaurant) =>
    rows.filter((r) => r.dish.restaurantId === restaurant.id).map(({ dish, category }) => ({ ...dish, category, restaurant, image: picture(dish.image, dish.name) })),
  )
  const picked: (typeof groups)[number] = []
  for (let i = 0; groups.some((g) => g[i]); i++) for (const g of groups) if (g[i]) picked.push(g[i])
  return picked
}
