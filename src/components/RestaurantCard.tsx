import Link from 'next/link'
import { Clock, Moped, Receipt } from '@phosphor-icons/react/dist/ssr'
import { art } from '@/lib/art'
import type { PublicRestaurant } from '@/lib/data'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'
import { Picture } from './Picture'

export function RestaurantCard({ restaurant: r }: { restaurant: PublicRestaurant }) {
  const open = isOpen(r)
  const cuisines = r.cuisines.map((c) => c.name)
  return (
    <Link href={`/restaurant/${r.slug}`} className="group block overflow-hidden rounded-3xl bg-card shadow-lg shadow-black/30 transition hover:-translate-y-1">
      <div className="relative">
        <Picture image={r.cover} fallback={art(...cuisines, r.name)} className={`slate aspect-[16/10] w-full ${open ? '' : 'grayscale'}`} />
        <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${open ? 'bg-leaf text-white' : 'bg-card2 text-snow'}`}>{open ? 'Open now' : 'Closed'}</span>
      </div>
      <div className="p-5">
        <h3 className="text-xl font-bold group-hover:text-flame">{r.name}</h3>
        <p className="text-sm text-fog">{cuisines.join(', ')}</p>
        <ul className="mt-4 space-y-1.5 text-sm">
          {r.deliveryMinutes ? <li className="flex items-center gap-2"><Clock size={17} aria-hidden />{r.deliveryMinutes} min</li> : null}
          <li className="flex items-center gap-2"><Moped size={17} aria-hidden />{r.deliveryFee ? `${gbp(r.deliveryFee)} delivery` : 'Free delivery'}</li>
          {r.minimumOrder ? <li className="flex items-center gap-2"><Receipt size={17} aria-hidden />{gbp(r.minimumOrder)} minimum</li> : null}
        </ul>
      </div>
    </Link>
  )
}
