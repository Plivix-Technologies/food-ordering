import type { Metadata } from 'next'
import { DishBoard } from '@/components/DishBoard'
import { getHome } from '@/lib/data'
import { getDishCards } from '@/lib/dish-cards'

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Menu | ${(await getHome()).brandName}` }
}

export default async function MenuPage() {
  const dishes = await getDishCards()
  return (
    <div className="mx-auto min-h-[60vh] max-w-7xl px-4 pb-6 sm:px-6">
      {dishes.length > 0 ? <DishBoard dishes={dishes} heading="h1" /> : <p className="pt-6 text-fog">No dishes on the menu yet.</p>}
    </div>
  )
}
