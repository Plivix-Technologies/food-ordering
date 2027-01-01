/* Once an order is placed, nothing is carried over: every restaurant's cart is emptied. */
export function emptyCarts(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '')
  for (const key of keys) if (key === 'last-cart' || /^cart-\d+$/.test(key)) storage.removeItem(key)
}
