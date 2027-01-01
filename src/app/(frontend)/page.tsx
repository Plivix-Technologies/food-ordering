import { redirect } from 'next/navigation'
import { DishBoard } from '@/components/DishBoard'
import { HeroSlider, type Slide } from '@/components/HeroSlider'
import { HowItWorks } from '@/components/HowItWorks'
import { LastOrder } from '@/components/LastOrder'
import { RestaurantList } from '@/components/RestaurantList'
import { getHome, picture } from '@/lib/data'
import { getDishCards } from '@/lib/dish-cards'

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Saved links from when the restaurants were listed on this page.
  const old = new URLSearchParams(Object.entries(await searchParams).filter(([key]) => ['q', 'cuisine', 'open'].includes(key)))
  if (old.size) redirect(`/restaurants?${old}`)

  const [home, cards] = await Promise.all([getHome(), getDishCards()])
  // The dishes ticked in the admin panel; until one is ticked, the dearest of each restaurant's first dishes.
  const ticked = cards.filter((d) => d.featured)
  const featured = (ticked.length ? ticked : cards.slice(0, 9).sort((x, y) => y.amount - x.amount)).slice(0, ticked.length ? 6 : 3)
  const slides: Slide[] = [
    { title: home.headline, text: home.intro || '', image: picture(home.bannerImage), fallback: '/cut/hero.webp', primary: ['See the menu', '/menu'], secondary: ['Restaurants', '/restaurants'] },
    ...featured.map((d): Slide => ({
      title: d.name,
      text: d.description || `From ${d.restaurant.name}`,
      image: d.image,
      fallback: d.fallback,
      price: d.price,
      primary: ['Order now', `/restaurant/${d.restaurant.slug}`],
      secondary: ['See the menu', '/menu'],
    })),
  ]
  return (
    <>
      <HeroSlider slides={slides} />
      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <LastOrder />
        {cards.length > 0 && <DishBoard dishes={cards} />}
        <RestaurantList />
      </div>
      {home.promoTitle && <HowItWorks />}
    </>
  )
}
