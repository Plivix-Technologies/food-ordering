import Link from 'next/link'
import { HandCoins, MagnifyingGlass, Moped, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { DishBoard, type Dish } from '@/components/DishBoard'
import { HeroSlider, type Slide } from '@/components/HeroSlider'
import { Picture } from '@/components/Picture'
import { RestaurantCard } from '@/components/RestaurantCard'
import { art } from '@/lib/art'
import { getCuisines, getDishes, getHome, getRestaurants, picture, rs } from '@/lib/data'
import { isOpen } from '@/lib/hours'

type Params = { q?: string; cuisine?: string; open?: string }

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', cuisine = '', open = '' } = await searchParams
  const [home, cuisines, restaurants, dishes] = await Promise.all([getHome(), getCuisines(), getRestaurants(), getDishes()])
  const filtering = Boolean(q || cuisine || open)
  const term = String(q).toLowerCase()
  const shown = restaurants
    .filter(
      (r) =>
        r.name.toLowerCase().includes(term) &&
        (!cuisine || (r.cuisines || []).some((c) => typeof c === 'object' && c.slug === cuisine)) &&
        (!open || isOpen(r)),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  const banner = picture(home.bannerImage)
  const promo = picture(home.promoImage)
  const cards: (Dish & { featured: boolean; amount: number })[] = dishes.flatMap((d) => {
    const r = typeof d.restaurant === 'object' ? d.restaurant : null
    const category = typeof d.category === 'object' ? d.category.name : ''
    if (!r) return []
    return [{
      id: d.id,
      name: d.name,
      description: d.description || '',
      price: rs(d.price),
      amount: d.price,
      featured: Boolean(d.showOnHome),
      category,
      restaurant: { id: r.id, name: r.name, slug: r.slug || '' },
      image: picture(d.image),
      fallback: art(d.name, category),
    }]
  })
  // The dishes ticked in the admin panel; until one is ticked, the dearest of each restaurant's first dishes.
  const ticked = cards.filter((d) => d.featured)
  const featured = (ticked.length ? ticked : cards.slice(0, 9).sort((x, y) => y.amount - x.amount)).slice(0, ticked.length ? 6 : 3)
  const slides: Slide[] = [
    { title: home.headline, text: home.intro || '', image: banner, fallback: '/cut/hero.webp', primary: ['See the menu', '#menu'], secondary: ['Restaurants', '#restaurants'] },
    ...featured.map((d): Slide => ({
      title: d.name,
      text: d.description || `From ${d.restaurant.name}`,
      image: d.image,
      fallback: d.fallback,
      price: d.price,
      primary: ['Order now', `/restaurant/${d.restaurant.slug}`],
      secondary: ['See the menu', '#menu'],
    })),
  ]
  const link = (next: Params) => {
    const s = new URLSearchParams(Object.entries({ q, cuisine, open, ...next }).filter(([, v]) => v) as [string, string][])
    return s.size ? `/?${s}#restaurants` : '/#restaurants'
  }
  const chip = (on: boolean) => `flex h-11 items-center rounded-full px-5 text-[15px] ${on ? 'bg-snow font-semibold text-coal' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`

  return (
    <>
      {!filtering && <HeroSlider slides={slides} />}

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        {!filtering && cards.length > 0 && <DishBoard dishes={cards} />}

        <section id="restaurants" aria-labelledby="all-title" className="scroll-mt-4 pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="all-title" className="text-4xl uppercase">{filtering ? 'Results' : 'Restaurants'}</h2>
            <form id="search" action="/#restaurants" role="search" className="flex w-full scroll-mt-24 items-center gap-2 rounded-full bg-card2 px-4 sm:w-80">
              <MagnifyingGlass size={20} aria-hidden />
              <input name="q" defaultValue={q} aria-label="Search restaurants" placeholder="Search restaurants" className="w-full bg-transparent py-3 outline-none" />
              {cuisine ? <input type="hidden" name="cuisine" value={cuisine} /> : null}
            </form>
          </div>
          <div className="no-scrollbar mt-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/12 bg-card p-2">
            {cuisines.map((c) => (
              <Link key={c.id} href={link({ cuisine: cuisine === c.slug ? '' : c.slug || '' })} aria-current={cuisine === c.slug || undefined} className={`shrink-0 ${chip(cuisine === c.slug)}`}>{c.name}</Link>
            ))}
            <Link href={link({ open: open ? '' : '1' })} className={`shrink-0 ${chip(Boolean(open))}`}>Open now</Link>
            {filtering && <Link href="/#restaurants" className={`shrink-0 ${chip(false)}`}>Clear filters</Link>}
          </div>
          {shown.length === 0 ? (
            <p className="mt-6 text-fog">No restaurant matches this. Clear the filters to see all of them.</p>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </div>
          )}
        </section>
      </div>

      {home.promoTitle && (
        <section id="how" aria-labelledby="promo-title" className="slate scroll-mt-4">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 id="promo-title" className="max-w-lg text-4xl sm:text-5xl">{home.promoTitle}</h2>
              <p className="mt-4 max-w-md text-lg text-fog">{home.promoText}</p>
              <ul className="mt-8 grid gap-5 sm:grid-cols-3">
                {([
                  [Moped, 'Restaurant delivery', 'Your food comes straight from the kitchen.'],
                  [HandCoins, 'Cash on delivery', 'Pay when it arrives at your door.'],
                  [UserCircle, 'No account', 'Just your name, phone and address.'],
                ] as const).map(([Icon, title, text]) => (
                  <li key={title}>
                    <span className="grid size-14 place-items-center rounded-full bg-red text-white"><Icon size={28} weight="fill" aria-hidden /></span>
                    <span className="mt-3 block font-bold">{title}</span>
                    <span className="text-sm text-fog">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Picture image={promo} fallback="/cut/karahi.webp" className="h-64 w-full rounded-3xl sm:h-96" />
          </div>
        </section>
      )}
    </>
  )
}
