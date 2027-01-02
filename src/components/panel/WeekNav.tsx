import Link from 'next/link'
import { mondayOf } from '@/lib/pay'

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const weekName = (monday: string) => day.formatRange(new Date(`${monday}T12:00:00Z`), new Date(Date.parse(`${monday}T12:00:00Z`) + 6 * 86_400_000))

export function WeekNav({ base, week }: { base: string; week: string }) {
  return (
    <nav aria-label="Week" className="mb-2 flex flex-wrap items-center gap-2 text-sm">
      <Link href={`${base}?week=${mondayOf(week, -1)}`} className="btn">Previous week</Link>
      <strong>{weekName(week)}</strong>
      <Link href={`${base}?week=${mondayOf(week, 1)}`} className="btn">Next week</Link>
    </nav>
  )
}
