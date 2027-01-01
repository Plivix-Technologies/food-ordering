import { gbp, parsePounds } from './money'

/* Order rules. Everything from the customer is treated as untrusted; prices come only from the menu. */

export const MAX_QUANTITY = 50

export type Choice = { name: string; price: number }
export type DishOptions = { sizes: Choice[]; extras: Choice[] }
export const hasOptions = (o?: DishOptions | null) => Boolean(o && (o.sizes.length || o.extras.length))

export type MenuLine = { id: number; name: string; price: number; available?: boolean | null; options?: DishOptions | null }
export type OrderLine = { itemId: number; name: string; price: number; quantity: number; size?: string; extras?: string[]; options?: string }
export type Customer = { name: string; phone: string; address: string; postcode: string; note: string }
export type Rules = { deliveryFee: number; minimumOrder: number; offerPercent?: number; offerMinimum?: number }

export type Fulfilment = 'delivery' | 'collection'
export const readFulfilment = (value: unknown): Fulfilment => (value === 'collection' ? 'collection' : 'delivery')

// Someone picking up their own food pays no delivery fee and has no minimum. An offer counts for both.
export const rulesFor = (restaurant: Rules, fulfilment: Fulfilment): Rules => {
  const { deliveryFee, minimumOrder, offerPercent, offerMinimum } = restaurant
  const offer = offerPercent ? { offerPercent, offerMinimum: offerMinimum || 0 } : {}
  return fulfilment === 'collection' ? { deliveryFee: 0, minimumOrder: 0, ...offer } : { deliveryFee, minimumOrder, ...offer }
}

// Money off the food, never off delivery.
export const discountFor = (subtotal: number, rules: { offerPercent?: number; offerMinimum?: number }) =>
  rules.offerPercent && subtotal >= (rules.offerMinimum || 0) ? Math.round((subtotal * rules.offerPercent) / 100) : 0

// One dish with its size and extras. Extras are sorted, so the order they were ticked in does not matter.
export const lineKey = (id: number, size = '', extras: string[] = []) => (size || extras.length ? JSON.stringify([id, size, [...extras].sort()]) : String(id))

export function readKey(key: string): { id: number; size: string; extras: string[] } | null {
  if (/^\d+$/.test(key)) return { id: Number(key), size: '', extras: [] }
  try {
    const [id, size, extras] = JSON.parse(key)
    return Number.isInteger(id) && typeof size === 'string' && Array.isArray(extras) ? { id, size, extras } : null
  } catch {
    return null
  }
}

// The price of one portion, or null when the size or an extra is not on the menu.
export function unitPrice(item: MenuLine, size: string, extras: unknown[]): number | null {
  const options = item.options ?? { sizes: [], extras: [] }
  let price = item.price
  if (options.sizes.length) {
    const chosen = options.sizes.find((s) => s.name === size)
    if (!chosen) return null
    price = chosen.price
  } else if (size) return null
  if (new Set(extras).size !== extras.length) return null
  for (const name of extras) {
    const extra = options.extras.find((e) => e.name === name)
    if (!extra) return null
    price += extra.price
  }
  return price
}

export const optionLabel = (size: string, extras: string[]) => [size, ...extras].filter(Boolean).join(', ')

// A saved cart read against today's menu. Anything no longer offered is left out.
export function cartLines<T extends MenuLine>(cart: Record<string, number>, items: T[]) {
  return Object.entries(cart).flatMap(([key, quantity]) => {
    const parsed = readKey(key)
    const item = parsed && items.find((i) => i.id === parsed.id)
    if (!parsed || !item || item.available === false || !(quantity > 0)) return []
    const price = unitPrice(item, parsed.size, parsed.extras)
    if (price === null) return []
    return [{ key, item, quantity, price, size: parsed.size, extras: parsed.extras, label: optionLabel(parsed.size, parsed.extras) }]
  })
}

// "Large 9.50" per line, as a restaurant types it. Null when a line cannot be read or a name repeats.
export function parseOptionLines(text: string): Choice[] | null {
  const choices: Choice[] = []
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const match = line.match(/^(.+?)\s+(£?\s*[\d.]+)$/)
    const price = match && parsePounds(match[2])
    const name = match?.[1].trim().slice(0, 40)
    if (!name || price === null || price === undefined || choices.some((c) => c.name.toLowerCase() === name.toLowerCase())) return null
    choices.push({ name, price })
  }
  return choices.length > 20 ? null : choices
}

export function priceOrder(
  menu: MenuLine[],
  requested: unknown,
  rules: Rules,
): { error: string } | { lines: OrderLine[]; subtotal: number; discount: number; deliveryFee: number; total: number } {
  if (!Array.isArray(requested) || requested.length === 0 || requested.length > 100) return { error: 'Your order is empty.' }
  const lines: OrderLine[] = []
  const seen = new Set<string>()
  const gone = 'A dish in your order is no longer available. Go back to the menu and check your order.'
  for (const entry of requested) {
    const { id, quantity, size = '', extras = [] } = (entry ?? {}) as { id?: unknown; quantity?: unknown; size?: unknown; extras?: unknown }
    const item = menu.find((m) => m.id === id)
    if (!item || item.available === false || typeof size !== 'string' || !Array.isArray(extras) || extras.length > 20) return { error: gone }
    const price = unitPrice(item, size, extras)
    if (price === null) return { error: gone }
    const key = lineKey(item.id, size, extras as string[])
    if (seen.has(key) || !Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
      return { error: `You can order 1 to ${MAX_QUANTITY} of each dish.` }
    }
    seen.add(key)
    const label = optionLabel(size, extras as string[])
    lines.push({ itemId: item.id, name: item.name, price, quantity: quantity as number, ...(label ? { size, extras: extras as string[], options: label } : {}) })
  }
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  if (subtotal < rules.minimumOrder) return { error: `The minimum order is ${gbp(rules.minimumOrder)}.` }
  const discount = discountFor(subtotal, rules)
  return { lines, subtotal, discount, deliveryFee: rules.deliveryFee, total: subtotal - discount + rules.deliveryFee }
}

// UK numbers, with or without +44.
export function normalizePhone(value: string): string | null {
  if (!/^\+?[\d\s()-]+$/.test(value.trim())) return null
  const digits = value.replace(/\(0\)/g, '').replace(/\D/g, '').replace(/^(0044|44)0?/, '0')
  return /^0[1-37]\d{8,9}$/.test(digits) ? digits : null
}

export function normalizePostcode(value: string): string | null {
  const match = value.replace(/\s/g, '').toUpperCase().match(/^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/)
  return match ? `${match[1]} ${match[2]}` : null
}

// What is wrong with one checkout field, or '' when it is fine. The form and the server share this.
export function fieldProblem(field: keyof Customer, value: string): string {
  const text = value.trim()
  if (field === 'name') return text.length < 2 ? 'Enter your name.' : ''
  if (field === 'phone') return normalizePhone(text.slice(0, 25)) ? '' : 'Enter a phone number we can call, for example 07400 123456.'
  if (field === 'address') return text.length < 8 ? 'Enter the full delivery address, with house number and street.' : ''
  if (field === 'postcode') return normalizePostcode(text.slice(0, 12)) ? '' : 'Enter a UK postcode, for example M1 4BT.'
  return ''
}

export function readCustomer(input: unknown, fulfilment: Fulfilment = 'delivery'): { error: string; field: keyof Customer } | { customer: Customer } {
  const data = (input ?? {}) as Record<string, unknown>
  const text = (key: string, max: number) => (typeof data[key] === 'string' ? (data[key] as string).trim().slice(0, max) : '')
  // A collection order needs no address.
  const needed: (keyof Customer)[] = fulfilment === 'collection' ? ['name', 'phone'] : ['name', 'phone', 'address', 'postcode']
  for (const field of needed) {
    const error = fieldProblem(field, text(field, 300))
    if (error) return { error, field }
  }
  const delivery = fulfilment === 'delivery'
  return {
    customer: {
      name: text('name', 80),
      phone: normalizePhone(text('phone', 25))!,
      address: delivery ? text('address', 300) : '',
      postcode: delivery ? normalizePostcode(text('postcode', 12))! : '',
      note: text('note', 300),
    },
  }
}

// Percent commission is held in basis points (1250 = 12.5%), fixed commission in pence.
export function commissionFor(type: string | null | undefined, value: number | null | undefined, subtotal: number): number {
  if (!value) return 0
  return Math.round(type === 'fixed' ? value : (subtotal * value) / 10_000)
}
