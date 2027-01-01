import { gbp } from './money'

/* Order rules. Everything from the customer is treated as untrusted; prices come only from the menu. */

export const MAX_QUANTITY = 50

export type MenuLine = { id: number; name: string; price: number; available?: boolean | null }
export type OrderLine = { itemId: number; name: string; price: number; quantity: number }
export type Customer = { name: string; phone: string; address: string; postcode: string; note: string }

export type Fulfilment = 'delivery' | 'collection'
export const readFulfilment = (value: unknown): Fulfilment => (value === 'collection' ? 'collection' : 'delivery')

// Someone picking up their own food pays no delivery fee and has no minimum.
export const rulesFor = (restaurant: { deliveryFee: number; minimumOrder: number }, fulfilment: Fulfilment) =>
  fulfilment === 'collection' ? { deliveryFee: 0, minimumOrder: 0 } : { deliveryFee: restaurant.deliveryFee, minimumOrder: restaurant.minimumOrder }

export function priceOrder(
  menu: MenuLine[],
  requested: unknown,
  rules: { deliveryFee: number; minimumOrder: number },
): { error: string } | { lines: OrderLine[]; subtotal: number; deliveryFee: number; total: number } {
  if (!Array.isArray(requested) || requested.length === 0 || requested.length > 100) return { error: 'Your order is empty.' }
  const lines: OrderLine[] = []
  const seen = new Set<number>()
  for (const entry of requested) {
    const { id, quantity } = (entry ?? {}) as { id?: unknown; quantity?: unknown }
    const item = menu.find((m) => m.id === id)
    if (!item || item.available === false) return { error: 'A dish in your order is no longer available. Go back to the menu and check your order.' }
    if (seen.has(item.id) || !Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
      return { error: `You can order 1 to ${MAX_QUANTITY} of each dish.` }
    }
    seen.add(item.id)
    lines.push({ itemId: item.id, name: item.name, price: item.price, quantity: quantity as number })
  }
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  if (subtotal < rules.minimumOrder) return { error: `The minimum order is ${gbp(rules.minimumOrder)}.` }
  return { lines, subtotal, deliveryFee: rules.deliveryFee, total: subtotal + rules.deliveryFee }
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

export function readCustomer(input: unknown, fulfilment: Fulfilment = 'delivery'): { error: string; field: keyof Customer } | { customer: Customer } {
  const data = (input ?? {}) as Record<string, unknown>
  const text = (key: string, max: number) => (typeof data[key] === 'string' ? (data[key] as string).trim().slice(0, max) : '')
  const name = text('name', 80)
  const address = text('address', 300)
  const phone = normalizePhone(text('phone', 25))
  const postcode = normalizePostcode(text('postcode', 12))
  if (name.length < 2) return { error: 'Enter your name.', field: 'name' }
  if (!phone) return { error: 'Enter a phone number we can call, for example 07400 123456.', field: 'phone' }
  // A collection order needs no address.
  if (fulfilment === 'collection') return { customer: { name, phone, address: '', postcode: '', note: text('note', 300) } }
  if (address.length < 8) return { error: 'Enter the full delivery address, with house number and street.', field: 'address' }
  if (!postcode) return { error: 'Enter a UK postcode, for example M1 4BT.', field: 'postcode' }
  return { customer: { name, phone, address, postcode, note: text('note', 300) } }
}

// Percent commission is held in basis points (1250 = 12.5%), fixed commission in pence.
export function commissionFor(type: string | null | undefined, value: number | null | undefined, subtotal: number): number {
  if (!value) return 0
  return Math.round(type === 'fixed' ? value : (subtotal * value) / 10_000)
}
