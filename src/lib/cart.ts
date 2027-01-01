/* Once an order is placed, nothing is carried over: every restaurant's cart is emptied. */
export function emptyCarts(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '')
  for (const key of keys) if (key === 'last-cart' || /^cart-\d+$/.test(key)) storage.removeItem(key)
}

/* A dish changed from the cart takes the place of its old line. */
export function replaceLine(cart: Record<string, number>, from: string, to: string, quantity: number) {
  const next = { ...cart }
  delete next[from]
  next[to] = Math.min(50, (next[to] || 0) + quantity)
  return next
}

export type LastOrder = { token: string; slug: string; restaurant: string; at: number }

// What the browser kept about the latest order. Anything odd or older than 30 days is ignored.
export function readLastOrder(text: string | null, now = Date.now()): LastOrder | null {
  try {
    const o = JSON.parse(text || 'null') as LastOrder | null
    const ok = o && /^[0-9a-f-]{36}$/.test(o.token) && /^[a-z0-9-]+$/.test(o.slug) && typeof o.restaurant === 'string' && now - o.at < 30 * 86_400_000
    return ok ? o : null
  } catch {
    return null
  }
}
