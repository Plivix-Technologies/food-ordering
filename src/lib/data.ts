import { and, asc, avg, count, desc, eq } from 'drizzle-orm'
import { cache } from 'react'
import { categories, cuisines, db, dishes, restaurantCuisines, orders, restaurants, reviews, settings } from '../db'

/* What the public website may see. Commission never leaves this file. The restaurant's phone is shown only for allergy questions. */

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
  const [rows, links, ratings] = await Promise.all([
    db.select().from(restaurants).where(eq(restaurants.published, true)).orderBy(asc(restaurants.name)),
    db.select({ restaurantId: restaurantCuisines.restaurantId, name: cuisines.name, slug: cuisines.slug })
      .from(restaurantCuisines)
      .innerJoin(cuisines, eq(cuisines.id, restaurantCuisines.cuisineId))
      .orderBy(asc(cuisines.sort)),
    db.select({ restaurantId: reviews.restaurantId, average: avg(reviews.rating), count: count() }).from(reviews).where(eq(reviews.hidden, false)).groupBy(reviews.restaurantId),
  ])
  const rated = new Map(ratings.map((x) => [x.restaurantId, { average: Number(x.average).toFixed(1), count: x.count }]))
  return rows.map(({ commissionType, commissionValue, pendingCommissionType, pendingCommissionValue, stripeAccountId, phone, ...r }) => ({
    ...r,
    rating: rated.get(r.id) ?? null,
    cover: picture(r.cover, r.name),
    cuisines: links.filter((l) => l.restaurantId === r.id),
  }))
})

export type PublicRestaurant = Awaited<ReturnType<typeof getRestaurants>>[number]

export async function getMenu(slug: string) {
  const restaurant = (await getRestaurants()).find((r) => r.slug === slug)
  if (!restaurant) return null
  const [[contact], groups, items] = await Promise.all([
    db.select({ phone: restaurants.phone }).from(restaurants).where(eq(restaurants.id, restaurant.id)),
    db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(asc(categories.sort), asc(categories.id)),
    db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)).orderBy(asc(dishes.createdAt), asc(dishes.id)),
  ])
  return {
    restaurant,
    phone: contact?.phone ?? '',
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

// The newest reviews, with the customer's first name only.
export async function getReviews(restaurantId: number) {
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, name: orders.customerName })
    .from(reviews)
    .innerJoin(orders, eq(orders.id, reviews.orderId))
    .where(and(eq(reviews.restaurantId, restaurantId), eq(reviews.hidden, false)))
    .orderBy(desc(reviews.createdAt))
    .limit(12)
  return rows.map((r) => ({ ...r, name: r.name.trim().split(/\s+/)[0] }))
}
