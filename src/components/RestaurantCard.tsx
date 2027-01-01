import Link from 'next/link'
import { Clock, Moped, Receipt, ShoppingBag, Star } from '@phosphor-icons/react/dist/ssr'
import { art } from '@/lib/art'
import type { PublicRestaurant } from '@/lib/data'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'
import { Picture } from './Picture'

export function RestaurantCard({ restaurant: r, note = [] }: { restaurant: PublicRestaurant; note?: string[] }) {
  const open = isOpen(r)
  const cuisines = r.cuisines.map((c) => c.name)
  return (
    <Link href={`/restaurant/${r.slug}`} className="group block overflow-hidden rounded-2xl bg-card transition hover:bg-card2">
      <div className="relative">
        <Picture reveal image={r.cover} fallback={art(...cuisines, r.name)} className={`slate aspect-[2/1] w-full ${open ? '' : 'grayscale'}`} />
        <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-xs font-bold ${open ? 'bg-leaf text-white' : 'bg-card2 text-snow'}`}>{open ? 'Open now' : 'Closed'}</span>
        {r.offerPercent > 0 && <span className="absolute right-2 top-2 rounded-full bg-red px-2 py-0.5 text-xs font-bold text-white">{r.offerPercent}% off</span>}
      </div>
      <div className="p-2.5">
        <h3 className="truncate font-bold group-hover:text-flame">{r.name}</h3>
        <p className="truncate text-xs text-fog">{cuisines.join(', ')}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
          {r.rating ? <li className="flex items-center gap-1"><Star size={14} weight="fill" aria-hidden />{r.rating.average} ({r.rating.count})</li> : null}
          {r.deliveryMinutes ? <li className="flex items-center gap-1"><Clock size={14} aria-hidden />{r.deliveryMinutes} min</li> : null}
          <li className="flex items-center gap-1"><Moped size={14} aria-hidden />{r.deliveryFee ? `${gbp(r.deliveryFee)} delivery` : 'Free delivery'}</li>
          {r.minimumOrder ? <li className="flex items-center gap-1"><Receipt size={14} aria-hidden />{gbp(r.minimumOrder)} minimum</li> : null}
          {r.collection ? <li className="flex items-center gap-1"><ShoppingBag size={14} aria-hidden />Collection</li> : null}
        </ul>
        {note.map((line) => <p key={line} className="mt-1 truncate text-xs font-semibold text-flame">{line}</p>)}
      </div>
    </Link>
  )
}
