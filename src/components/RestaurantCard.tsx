import Link from 'next/link'
import { Clock, Moped } from '@phosphor-icons/react/dist/ssr'
import { picture, rs } from '@/lib/data'
import { isOpen } from '@/lib/hours'
import type { Restaurant } from '@/payload-types'
import { Picture } from './Picture'

export function RestaurantCard({ restaurant: r }: { restaurant: Restaurant }) {
  const open = isOpen(r)
  const cuisines = (r.cuisines || []).flatMap((c) => (typeof c === 'object' ? [c.name] : []))
  return (
    <Link href={`/restaurant/${r.slug}`} className="group block">
      <div className="relative">
        <Picture image={picture(r.cover)} name={r.name} className={`aspect-[16/9] w-full rounded-xl ${open ? '' : 'grayscale'}`} />
        {!open && <span className="absolute bottom-2 left-2 rounded-md bg-ink px-2 py-1 text-sm font-semibold text-white">Closed now</span>}
      </div>
      <h3 className="mt-3 text-lg font-bold group-hover:text-anar">{r.name}</h3>
      <p className="text-sm text-muted">{cuisines.join(', ')}</p>
      <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
        {r.deliveryMinutes ? <span className="flex items-center gap-1"><Clock size={16} aria-hidden />{r.deliveryMinutes} min</span> : null}
        <span className="flex items-center gap-1"><Moped size={16} aria-hidden />{r.deliveryFee ? `${rs(r.deliveryFee)} delivery` : 'Free delivery'}</span>
      </p>
    </Link>
  )
}
