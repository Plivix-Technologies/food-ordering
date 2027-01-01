import type { Metadata } from 'next'
import { RestaurantList, type Filters } from '@/components/RestaurantList'
import { getHome } from '@/lib/data'

export async function generateMetadata(): Promise<Metadata> {
  return { title: `Restaurants | ${(await getHome()).brandName}` }
}

export default async function RestaurantsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  return (
    <div className="mx-auto min-h-[60vh] max-w-7xl px-4 pb-6 sm:px-6">
      <RestaurantList {...await searchParams} heading="h1" />
    </div>
  )
}
