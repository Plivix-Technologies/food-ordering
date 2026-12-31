import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { Media } from '@/payload-types'

const client = () => getPayload({ config })

// overrideAccess: false keeps staff-only fields (commission, phone) out of the website.
const publicRead = { overrideAccess: false, pagination: false, depth: 1 } as const

export const getHome = cache(async () => (await client()).findGlobal({ slug: 'home-page', overrideAccess: false, depth: 1 }))

export async function getCuisines() {
  return (await (await client()).find({ collection: 'cuisines', sort: 'order', ...publicRead })).docs
}

export async function getRestaurants() {
  return (await (await client()).find({ collection: 'restaurants', sort: 'name', ...publicRead })).docs
}

export async function getMenu(slug: string) {
  const payload = await client()
  const restaurant = (await payload.find({ collection: 'restaurants', where: { slug: { equals: slug } }, ...publicRead })).docs[0]
  if (!restaurant) return null
  const where = { restaurant: { equals: restaurant.id } }
  const [categories, items] = await Promise.all([
    payload.find({ collection: 'categories', where, sort: 'order', ...publicRead, depth: 0 }),
    payload.find({ collection: 'menu-items', where, sort: 'createdAt', ...publicRead }),
  ])
  return {
    restaurant,
    sections: categories.docs
      .map((c) => ({
        id: c.id,
        name: c.name,
        items: items.docs.filter((i) => (typeof i.category === 'object' ? i.category.id : i.category) === c.id),
      }))
      .filter((s) => s.items.length > 0),
  }
}

// A few available dishes, taken in turn from each restaurant so one menu does not fill the row.
export async function getDishes(limit = 8) {
  const { docs } = await (await client()).find({ collection: 'menu-items', where: { available: { equals: true } }, sort: 'createdAt', ...publicRead })
  const groups = new Map<number, typeof docs>()
  for (const dish of docs) {
    if (typeof dish.restaurant !== 'object') continue
    groups.set(dish.restaurant.id, [...(groups.get(dish.restaurant.id) || []), dish])
  }
  const picked: typeof docs = []
  for (let i = 0; picked.length < limit && [...groups.values()].some((g) => g[i]); i++) {
    for (const g of groups.values()) if (g[i] && picked.length < limit) picked.push(g[i])
  }
  return picked
}

export const picture = (value: number | Media | null | undefined) =>
  value && typeof value === 'object' && value.url ? { src: value.url, alt: value.alt } : null

export const rs = (amount: number) => `Rs ${amount.toLocaleString('en-PK')}`
