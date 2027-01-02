import Link from 'next/link'
import { MagnifyingGlass, MapPin } from '@phosphor-icons/react/dist/ssr'
import { RememberPostcode } from '@/components/RememberPostcode'
import { RestaurantCard } from '@/components/RestaurantCard'
import { art } from '@/lib/art'
import { browse, readDistrict, type Filters } from '@/lib/browse'
import { locate } from '@/lib/locate'
import { getCuisines, getDishes, getRestaurants } from '@/lib/data'
import { normalizePostcode } from '@/lib/order'

export type { Filters }

const SORTS = [['', 'Recommended'], ['rating', 'Top rated'], ['time', 'Fastest delivery'], ['fee', 'Lowest delivery fee']]
const TOGGLES = [['open', 'Open now'], ['free', 'Free delivery'], ['top', 'Rated 4+'], ['collect', 'Collection']] as const
const PHOTOS: Record<string, string> = { indian: 'karahi', pakistani: 'biryani', burgers: 'burger', pizza: 'pizza', chinese: 'noodles', grill: 'kabab' }

/* The restaurants with their search, sorting and filters. Filtering always happens on /restaurants. */
export async function RestaurantList({ heading: Heading = 'h2', ...filters }: Filters & { heading?: 'h1' | 'h2' }) {
  const [cuisines, restaurants, dishes] = await Promise.all([getCuisines(), getRestaurants(), getDishes()])
  // A repeated query parameter arrives as a list; only plain text is used.
  const active = Object.fromEntries(Object.entries(filters).filter(([, v]) => typeof v === 'string' && v)) as Filters
  const place = active.postcode ? await locate(active.postcode) : null
  const shown = browse(restaurants.map((r) => ({ ...r, dishNames: dishes.filter((d) => d.restaurantId === r.id).map((d) => d.name) })), active, place === 'unknown' ? null : place)
  const filtering = Object.keys(active).length > 0
  const district = readDistrict(active.postcode ?? '')
  const link = (next: Filters) => {
    const s = new URLSearchParams(Object.entries({ ...active, ...next }).filter(([, v]) => v) as [string, string][])
    return s.size ? `/restaurants?${s}` : '/restaurants'
  }
  const chip = (on: boolean) => `flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sm lg:rounded-lg ${on ? 'bg-snow font-semibold text-coal' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`
  const box = 'flex items-center gap-2 rounded-full bg-card2 px-3'
  const input = 'w-full bg-transparent py-2 text-sm outline-none'
  const group = 'no-scrollbar flex gap-1 overflow-x-auto lg:grid'

  return (
    <section aria-labelledby="all-title" className="pt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id="all-title" className="text-2xl uppercase">{filtering ? 'Results' : 'Restaurants'}</Heading>
        <form id="search" action="/restaurants" role="search" className="flex w-full flex-wrap gap-2 md:w-auto">
          {Object.entries(active).filter(([k]) => k !== 'q' && k !== 'postcode').map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <label className={`${box} w-full sm:w-44`}>
            <MapPin size={18} aria-hidden />
            <input key={active.postcode} name="postcode" defaultValue={active.postcode} aria-label="Your postcode" placeholder="Your postcode" autoComplete="postal-code" className={`${input} uppercase placeholder:normal-case`} />
          </label>
          <label className={`${box} min-w-0 flex-1 md:w-72 md:flex-none`}>
            <MagnifyingGlass size={18} aria-hidden />
            <input key={active.q} name="q" defaultValue={active.q} aria-label="Search restaurants or dishes" placeholder="Restaurant or dish" className={input} />
          </label>
          <button className="rounded-full bg-red px-4 text-sm font-bold text-white hover:bg-red-deep">Search</button>
        </form>
      </div>
      {normalizePostcode(active.postcode ?? '') && <RememberPostcode value={normalizePostcode(active.postcode!)!} />}
      {active.postcode && !district && <p role="alert" className="mt-2 text-sm text-flame">That does not look like a UK postcode. Try something like BB5 1AB.</p>}

      <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" aria-label="Cuisines">
        {cuisines.map((c) => {
          const on = active.cuisine === c.slug
          return (
            <li key={c.id} className="w-24 shrink-0 sm:w-28">
              <Link href={link({ cuisine: on ? '' : c.slug })} aria-current={on || undefined} className={`block rounded-2xl border p-1.5 text-center hover:bg-card2 ${on ? 'border-snow bg-card2' : 'border-white/10 bg-card'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS[c.slug] ? `/cut/${PHOTOS[c.slug]}.webp` : art(c.name)} alt="" className="food-shadow mx-auto h-14 w-full object-contain sm:h-16" />
                <span className="mt-1 block truncate text-xs font-semibold">{c.name}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <div className="mt-3 grid gap-3 lg:grid-cols-[12rem_1fr]">
        <nav aria-label="Sort and filter" className="grid h-fit min-w-0 gap-2 lg:sticky lg:top-20">
          <div>
            <p className="mb-1 hidden text-sm font-bold lg:block">Sort by</p>
            <div className={group}>
              {SORTS.map(([value, label]) => <Link key={value} href={link({ sort: value })} aria-current={(active.sort ?? '') === value || undefined} className={chip((active.sort ?? '') === value)}>{label}</Link>)}
            </div>
          </div>
          <div>
            <p className="mb-1 hidden text-sm font-bold lg:block">Filters</p>
            <div className={group}>
              {TOGGLES.map(([key, label]) => <Link key={key} href={link({ [key]: active[key] ? '' : '1' })} aria-pressed={Boolean(active[key])} role="button" className={chip(Boolean(active[key]))}>{label}</Link>)}
              {filtering && <Link href="/restaurants" className={`${chip(false)} underline`}>Clear all</Link>}
            </div>
          </div>
        </nav>
        {shown.length === 0 ? (
          <p className="text-fog">No restaurant matches this. <Link href="/restaurants" className="font-bold text-flame underline">Clear filters and show all</Link></p>
        ) : (
          <div className="grid h-fit grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-4">
            {shown.map((r) => (
              <RestaurantCard
                key={r.id}
                restaurant={r}
                note={[
                  r.area === 'delivers' ? `Delivers to ${district}` : r.area === 'collect' ? `Collection only for ${district}` : r.area === 'unknown' ? 'Delivery area not confirmed' : '',
                  r.matched.slice(0, 2).join(', '),
                ].filter(Boolean)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
