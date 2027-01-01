import type { Metadata } from 'next'
import Link from 'next/link'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'
import { RestaurantCard } from '@/components/RestaurantCard'
import { getCuisines, getHome, getRestaurants } from '@/lib/data'
import { isOpen } from '@/lib/hours'

type Params = { q?: string; cuisine?: string; open?: string }

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Restaurants | ${(await getHome()).brandName}` }
}

export default async function RestaurantsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', cuisine = '', open = '' } = await searchParams
  const [cuisines, restaurants] = await Promise.all([getCuisines(), getRestaurants()])
  const filtering = Boolean(q || cuisine || open)
  const term = String(q).toLowerCase()
  const shown = restaurants
    .filter(
      (r) =>
        r.name.toLowerCase().includes(term) &&
        (!cuisine || r.cuisines.some((c) => c.slug === cuisine)) &&
        (!open || isOpen(r)),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  const link = (next: Params) => {
    const s = new URLSearchParams(Object.entries({ q, cuisine, open, ...next }).filter(([, v]) => v) as [string, string][])
    return s.size ? `/restaurants?${s}` : '/restaurants'
  }
  const chip = (on: boolean) => `flex h-9 items-center rounded-full px-3.5 text-sm ${on ? 'bg-snow font-semibold text-coal' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`

  return (
    <div className="mx-auto min-h-[60vh] max-w-7xl px-4 pb-6 sm:px-6">
        <section aria-labelledby="all-title" className="pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 id="all-title" className="text-2xl uppercase">{filtering ? 'Results' : 'Restaurants'}</h1>
            <form id="search" action="/restaurants" role="search" className="flex w-full items-center gap-2 rounded-full bg-card2 px-3 sm:w-72">
              <MagnifyingGlass size={20} aria-hidden />
              {open ? <input type="hidden" name="open" value={open} /> : null}
              <input name="q" defaultValue={q} aria-label="Search restaurants" placeholder="Search restaurants" className="w-full bg-transparent py-2 text-sm outline-none" />
              {cuisine ? <input type="hidden" name="cuisine" value={cuisine} /> : null}
            </form>
          </div>
          <div className="no-scrollbar mt-2 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/12 bg-card p-1">
            {cuisines.map((c) => (
              <Link key={c.id} href={link({ cuisine: cuisine === c.slug ? '' : c.slug || '' })} aria-current={cuisine === c.slug || undefined} className={`shrink-0 ${chip(cuisine === c.slug)}`}>{c.name}</Link>
            ))}
            <Link href={link({ open: open ? '' : '1' })} className={`shrink-0 ${chip(Boolean(open))}`}>Open now</Link>
            {filtering && <Link href="/restaurants" className={`shrink-0 ${chip(false)}`}>Clear filters</Link>}
          </div>
          {shown.length === 0 ? (
            <p className="mt-3 text-fog">No restaurant matches this. Clear the filters to see all of them.</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
              {shown.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </section>
    </div>
  )
}
