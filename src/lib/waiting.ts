const LATE_AFTER = 10

/* How long a new order has been waiting for someone to confirm it. */
export function waiting(since: Date, now = new Date()) {
  const min = Math.max(0, Math.floor((+now - +since) / 60_000))
  const length = min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`
  return { text: min < 1 ? 'Just in' : `Waiting ${length}`, late: min >= LATE_AFTER }
}
