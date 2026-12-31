export type Availability = 'auto' | 'open' | 'closed'

export const TIME_ZONE = 'Europe/London'

const minutes = (value: string) => {
  const [h, m] = value.split(':').map(Number)
  return h * 60 + m
}

export function isOpen(
  r: { availability?: Availability | null; opensAt?: string | null; closesAt?: string | null },
  now = new Date(),
): boolean {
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
