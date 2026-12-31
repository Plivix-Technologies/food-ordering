/* Order rules. Everything from the customer is treated as untrusted; prices come only from the menu. */

export const MAX_QUANTITY = 50

export type MenuLine = { id: number; name: string; price: number; available?: boolean | null }
export type OrderLine = { itemId: number; name: string; price: number; quantity: number }
export type Customer = { name: string; phone: string; address: string; area: string; note: string }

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
  if (subtotal < rules.minimumOrder) return { error: `The minimum order is Rs ${rules.minimumOrder.toLocaleString('en-PK')}.` }
  return { lines, subtotal, deliveryFee: rules.deliveryFee, total: subtotal + rules.deliveryFee }
}

export function normalizePhone(value: string): string | null {
  if (!/^\+?[\d\s()-]+$/.test(value.trim())) return null
  const digits = value.replace(/\D/g, '').replace(/^(0092|92)(?=\d{9,10}$)/, '0')
  return /^0\d{9,10}$/.test(digits) ? digits : null
}

export function readCustomer(input: unknown): { error: string; field: keyof Customer } | { customer: Customer } {
  const data = (input ?? {}) as Record<string, unknown>
  const text = (key: string, max: number) => (typeof data[key] === 'string' ? (data[key] as string).trim().slice(0, max) : '')
  const name = text('name', 80)
  const address = text('address', 300)
  const phone = normalizePhone(text('phone', 25))
  if (name.length < 2) return { error: 'Enter your name.', field: 'name' }
  if (!phone) return { error: 'Enter a phone number we can call, for example 0300 1234567.', field: 'phone' }
  if (address.length < 10) return { error: 'Enter the full delivery address, with house and street.', field: 'address' }
  return { customer: { name, phone, address, area: text('area', 120), note: text('note', 300) } }
}

export function commissionFor(type: string | null | undefined, value: number | null | undefined, subtotal: number): number {
  if (!value) return 0
  return Math.round(type === 'fixed' ? value : (subtotal * value) / 100)
}
