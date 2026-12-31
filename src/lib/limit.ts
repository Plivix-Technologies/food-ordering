const WINDOW = 10 * 60 * 1000
const recent = new Map<string, number[]>()

/* True when this key has already been used `limit` times in the last ten minutes. */
export function tooMany(key: string, limit: number) {
  const now = Date.now()
  const times = (recent.get(key) || []).filter((t) => now - t < WINDOW)
  if (recent.size > 5000) recent.clear()
  recent.set(key, [...times, now])
  return times.length >= limit
}
