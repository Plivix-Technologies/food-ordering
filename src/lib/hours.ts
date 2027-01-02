export type Availability = 'auto' | 'open' | 'closed'

export const TIME_ZONE = 'Europe/London'

const minutes = (value: string) => {
  const [h, m] = value.split(':').map(Number)
  return h * 60 + m
}

export function isOpen(
  r: { availability?: Availability | null; opensAt?: string | null; closesAt?: string | null; pausedUntil?: Date | null },
  now = new Date(),
): boolean {
  // A restaurant that is too busy pauses new orders for a while.
  if (r.pausedUntil && now < r.pausedUntil) return false
  if (r.availability === 'open') return true
  if (r.availability === 'closed') return false
  if (!r.opensAt || !r.closesAt) return true
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now)
  const t = minutes(clock)
  const from = minutes(r.opensAt)
  const to = minutes(r.closesAt)
  if (from === to) return true
  // A closing time earlier than the opening time runs past midnight.
  return from < to ? t >= from && t < to : t >= from || t < to
}

/* Later times a customer may ask for: every quarter hour from half an hour ahead, until the restaurant closes. */
export function timeSlots(r: Parameters<typeof isOpen>[0], now = new Date()): string[] {
  const quarter = 15 * 60_000
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const slots: string[] = []
  for (let t = Math.ceil((now.getTime() + 2 * quarter) / quarter) * quarter; t <= now.getTime() + 12 * 3_600_000; t += quarter) {
    if (!isOpen(r, new Date(t))) break
    slots.push(clock.format(t))
  }
  return slots
}

// Minutes from now until the clock in the UK next shows this time.
export function minutesUntil(time: string, now = new Date()) {
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  return (minutes(time) - minutes(clock) + 1440) % 1440 || 1440
}
