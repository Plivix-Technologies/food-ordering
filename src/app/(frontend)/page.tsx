import Link from 'next/link'
import { HandCoins, MagnifyingGlass, Moped, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { DishBoard, type Dish } from '@/components/DishBoard'
import { HeroSlider, type Slide } from '@/components/HeroSlider'
import { Picture } from '@/components/Picture'
import { RestaurantCard } from '@/components/RestaurantCard'
import { art } from '@/lib/art'
import { getCuisines, getDishes, getHome, getRestaurants, picture } from '@/lib/data'
import { gbp } from '@/lib/money'
import { isOpen } from '@/lib/hours'
import { hasOptions } from '@/lib/order'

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
        (!cuisine || r.cuisines.some((c) => c.slug === cuisine)) &&
        (!open || isOpen(r)),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured))
  const banner = picture(home.bannerImage)
  const promo = picture(home.promoImage)
  const cards: (Dish & { featured: boolean; amount: number })[] = dishes.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    price: `${d.options.sizes.length > 1 ? 'From ' : ''}${gbp(d.price)}`,
    choices: hasOptions(d.options),
    amount: d.price,
    featured: d.showOnHome,
    category: d.category,
    restaurant: { id: d.restaurant.id, name: d.restaurant.name, slug: d.restaurant.slug },
    image: d.image,
    fallback: art(d.name, d.category),
  }))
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
  const chip = (on: boolean) => `flex h-9 items-center rounded-full px-3.5 text-sm ${on ? 'bg-snow font-semibold text-coal' : 'font-medium text-snow/80 hover:bg-white/8 hover:text-snow'}`

  return (
    <>
      {!filtering && <HeroSlider slides={slides} />}

      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        {!filtering && cards.length > 0 && <DishBoard dishes={cards} />}

        <section id="restaurants" aria-labelledby="all-title" className="scroll-mt-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="all-title" className="text-2xl uppercase">{filtering ? 'Results' : 'Restaurants'}</h2>
            <form id="search" action="/#restaurants" role="search" className="flex w-full scroll-mt-24 items-center gap-2 rounded-full bg-card2 px-3 sm:w-72">
              <MagnifyingGlass size={20} aria-hidden />
              <input name="q" defaultValue={q} aria-label="Search restaurants" placeholder="Search restaurants" className="w-full bg-transparent py-2 text-sm outline-none" />
              {cuisine ? <input type="hidden" name="cuisine" value={cuisine} /> : null}
            </form>
          </div>
          <div className="no-scrollbar mt-2 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/12 bg-card p-1">
            {cuisines.map((c) => (
              <Link key={c.id} href={link({ cuisine: cuisine === c.slug ? '' : c.slug || '' })} aria-current={cuisine === c.slug || undefined} className={`shrink-0 ${chip(cuisine === c.slug)}`}>{c.name}</Link>
            ))}
            <Link href={link({ open: open ? '' : '1' })} className={`shrink-0 ${chip(Boolean(open))}`}>Open now</Link>
            {filtering && <Link href="/#restaurants" className={`shrink-0 ${chip(false)}`}>Clear filters</Link>}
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

      {home.promoTitle && (
        <section id="how" aria-labelledby="promo-title" className="slate scroll-mt-4">
          <div className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-6 sm:px-6 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 id="promo-title" className="max-w-lg text-2xl sm:text-3xl">{home.promoTitle}</h2>
              <p className="mt-1 max-w-md text-fog">{home.promoText}</p>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {([
                  [Moped, 'Delivery or collection', 'Delivered by the restaurant, or pick it up.'],
                  [HandCoins, 'Pay in cash', 'When it arrives, or when you collect.'],
                  [UserCircle, 'No account', 'Just your name and phone number.'],
                ] as const).map(([Icon, title, text]) => (
                  <li key={title} className="flex items-start gap-2 sm:block">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-red text-white"><Icon size={18} weight="fill" aria-hidden /></span>
                    <span><span className="block font-bold sm:mt-2">{title}</span><span className="text-sm text-fog">{text}</span></span>
                  </li>
                ))}
              </ul>
            </div>
            <Picture reveal image={promo} fallback="/cut/karahi.webp" className="hidden h-56 w-full rounded-2xl md:block" />
          </div>
        </section>
      )}
    </>
  )
}
