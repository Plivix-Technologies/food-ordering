import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CallOrderForm } from '@/components/agency/CallOrderForm'
import { isOpen } from '@/lib/hours'
import { getStaff } from '@/lib/staff'

export default async function PhoneOrder({ searchParams }: { searchParams: Promise<{ restaurant?: string }> }) {
  const { payload, user } = await getStaff()
  if (!user) redirect('/agency')

  const chosen = Number((await searchParams).restaurant)
  const restaurants = (await payload.find({ collection: 'restaurants', sort: 'name', pagination: false, depth: 0 })).docs
  const restaurant = restaurants.find((r) => r.id === chosen)
  const [categories, items] = restaurant
    ? await Promise.all([
        payload.find({ collection: 'categories', where: { restaurant: { equals: restaurant.id } }, sort: 'order', pagination: false, depth: 0 }),
        payload.find({ collection: 'menu-items', where: { restaurant: { equals: restaurant.id } }, sort: 'createdAt', pagination: false, depth: 0 }),
      ])
    : [null, null]

  return (
    <>
      <h1 className="text-4xl">Phone order</h1>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Restaurant">
        {restaurants.map((r) => (
          <li key={r.id}>
            <Link href={`/agency/new?restaurant=${r.id}`} aria-current={r.id === chosen || undefined} className={`block rounded-full border px-5 py-2 font-bold ${r.id === chosen ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
              {r.name}
              {isOpen(r) ? '' : ' (closed)'}
            </Link>
          </li>
        ))}
      </ul>

      {restaurant && categories && items ? (
        <CallOrderForm
          key={restaurant.id}
          restaurantId={restaurant.id}
          deliveryFee={restaurant.deliveryFee || 0}
          minimumOrder={restaurant.minimumOrder || 0}
          sections={categories.docs.map((c) => ({
            id: c.id,
            name: c.name,
            items: items.docs.filter((i) => i.category === c.id && i.available !== false).map((i) => ({ id: i.id, name: i.name, price: i.price })),
          }))}
        />
      ) : (
        <p className="mt-8 text-muted">Choose the restaurant the caller wants.</p>
      )}
    </>
  )
}
