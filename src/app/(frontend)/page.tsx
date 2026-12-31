import Link from 'next/link'
import { CuisineIcon } from '@/components/CuisineIcon'
import { Picture } from '@/components/Picture'
import { RestaurantCard } from '@/components/RestaurantCard'
import { getCuisines, getHome, getRestaurants, picture } from '@/lib/data'
import { isOpen } from '@/lib/hours'

type Params = { q?: string; cuisine?: string; open?: string }

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', cuisine = '', open = '' } = await searchParams
  const [home, cuisines, restaurants] = await Promise.all([getHome(), getCuisines(), getRestaurants()])
  const filtering = Boolean(q || cuisine || open)
  const shown = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(String(q).toLowerCase()) &&
      (!cuisine || (r.cuisines || []).some((c) => typeof c === 'object' && c.slug === cuisine)) &&
      (!open || isOpen(r)),
  )
  const featured = restaurants.filter((r) => r.featured)
  const banner = picture(home.bannerImage)
  const link = (next: Params) => {
    const s = new URLSearchParams(Object.entries({ q, cuisine, open, ...next }).filter(([, v]) => v) as [string, string][])
    return s.size ? `/?${s}#all` : '/#all'
  }
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm font-semibold ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`

  return (
    <>
      {!filtering && (
        <section className="bg-anar text-white">
          <div className={`mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:py-14 ${banner ? 'md:grid-cols-2' : ''}`}>
            <div className={banner ? '' : 'max-w-4xl'}>
              <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-6xl">{home.headline}</h1>
              <p className="mt-4 max-w-md text-lg text-white/90">{home.intro}</p>
              <a href="#all" className="mt-6 inline-block rounded-full bg-haldi px-6 py-3 font-bold text-ink hover:bg-white">See restaurants</a>
            </div>
            {banner && <Picture image={banner} name={home.brandName} className="aspect-[4/3] w-full rounded-2xl" />}
          </div>
          <div className="weave border-t-4 border-paper" aria-hidden />
        </section>
      )}

      <div className="mx-auto max-w-6xl px-4">
        <section aria-labelledby="cuisines" className="pt-10">
          <h2 id="cuisines" className="text-2xl font-bold">What would you like to eat?</h2>
          <ul className="no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2">
            {cuisines.map((c) => (
              <li key={c.id} className="shrink-0">
                <Link href={link({ cuisine: cuisine === c.slug ? '' : c.slug || '' })} aria-current={cuisine === c.slug || undefined} className="block w-24 text-center">
                  <Picture image={picture(c.image)} name={c.name} icon={<CuisineIcon slug={c.slug || ''} />} className={`size-24 rounded-full border-4 ${cuisine === c.slug ? 'border-anar' : 'border-transparent'}`} />
                  <span className="mt-2 block text-sm font-semibold">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {!filtering && featured.length > 0 && (
          <section aria-labelledby="featured" className="pt-10">
            <h2 id="featured" className="text-2xl font-bold">Featured restaurants</h2>
            <div className="mt-4 grid gap-8 sm:grid-cols-2">
              {featured.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          </section>
        )}

        <section id="all" aria-labelledby="all-title" className="scroll-mt-4 pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="all-title" className="text-2xl font-bold">{filtering ? 'Results' : 'All restaurants'}</h2>
            <div className="flex gap-2">
              <Link href={link({ open: open ? '' : '1' })} className={chip(Boolean(open))}>Open now</Link>
              {filtering && <Link href="/#all" className={chip(false)}>Clear filters</Link>}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="mt-6 text-muted">No restaurant matches this. Clear the filters to see all of them.</p>
          ) : (
            <div className="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
