import { isOpen, type Availability } from './hours'

/* Which restaurants a visitor sees, and in what order. */

// "BB5 1AB", "bb51ab" and "BB5" all give "BB5". Anything else gives ''.
export function readDistrict(value: string): string {
  const text = value.trim().toUpperCase().replace(/\s+/g, ' ')
  const full = text.replace(/ /g, '').match(/^([A-Z]{1,2}\d[A-Z\d]?)\d[A-Z]{2}$/)
  if (full) return full[1]
  return /^[A-Z]{1,2}\d[A-Z\d]?$/.test(text) ? text : ''
}

export function parseDistricts(text: string): string[] {
  const parts = text.split(/[,;\n]+/).flatMap((part) => (readDistrict(part) ? [readDistrict(part)] : part.split(/\s+/).map(readDistrict)))
  return [...new Set(parts.filter(Boolean))]
}

// null: the restaurant has not said where it delivers.
export function delivers(postcodes: string, district: string): boolean | null {
  const list = parseDistricts(postcodes)
  return list.length ? list.includes(district) : null
}

export type Filters = { q?: string; cuisine?: string; open?: string; offers?: string; free?: string; top?: string; collect?: string; sort?: string; postcode?: string }

type Listed = {
  name: string
  featured: boolean
  postcodes: string
  collection: boolean
  offerPercent: number
  deliveryFee: number
  deliveryMinutes: number | null
  rating: { average: string; count: number } | null
  availability: Availability
  opensAt: string
  closesAt: string
  cuisines: { slug: string | null }[]
  dishNames: string[]
}

export type Area = 'delivers' | 'unknown' | 'collect' | null

const stars = (r: Listed) => Number(r.rating?.average ?? 0)
const order: Record<string, (a: Listed, b: Listed) => number> = {
  rating: (a, b) => stars(b) - stars(a),
  time: (a, b) => (a.deliveryMinutes ?? 9999) - (b.deliveryMinutes ?? 9999),
  fee: (a, b) => a.deliveryFee - b.deliveryFee,
}
const areaRank = { delivers: 0, unknown: 1, collect: 2 }

export function browse<T extends Listed>(restaurants: T[], filters: Filters): (T & { matched: string[]; area: Area })[] {
  const term = (filters.q ?? '').trim().toLowerCase()
  const district = readDistrict(filters.postcode ?? '')
  return restaurants
    .flatMap((r) => {
      const named = r.name.toLowerCase().includes(term)
      const matched = term ? r.dishNames.filter((d) => d.toLowerCase().includes(term)) : []
      const reach = district ? delivers(r.postcodes, district) : null
      const area: Area = !district ? null : reach ? 'delivers' : reach === null ? 'unknown' : r.collection ? 'collect' : null
      const keep =
        (named || matched.length > 0) &&
        (!district || area !== null) &&
        (!filters.cuisine || r.cuisines.some((c) => c.slug === filters.cuisine)) &&
        (!filters.open || isOpen(r)) &&
        (!filters.offers || r.offerPercent > 0) &&
        (!filters.free || r.deliveryFee === 0) &&
        (!filters.top || stars(r) >= 4) &&
        (!filters.collect || r.collection)
      return keep ? [{ ...r, matched, area }] : []
    })
    .sort(
      (a, b) =>
        (a.area && b.area ? areaRank[a.area] - areaRank[b.area] : 0) ||
        (order[filters.sort ?? '']?.(a, b) ?? Number(b.featured) - Number(a.featured)),
    )
}
