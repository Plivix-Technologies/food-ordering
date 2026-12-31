import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { CallOrderForm } from '@/components/desk/CallOrderForm'
import { PageHead } from '@/components/panel/Shell'
import { categories, db, dishes, restaurants } from '@/db'
import { formId } from '@/lib/forms'
import { isOpen } from '@/lib/hours'
import { requireStaff } from '@/lib/staff'

export default async function PhoneOrder({ searchParams }: { searchParams: Promise<{ restaurant?: string }> }) {
  await requireStaff()
  const chosen = formId((await searchParams).restaurant ?? null)
  const list = await db.select().from(restaurants).orderBy(restaurants.name)
  const restaurant = list.find((r) => r.id === chosen)
  const [sections, menu] = restaurant
    ? await Promise.all([
        db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(categories.sort, categories.id),
        db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)).orderBy(dishes.id),
      ])
    : [[], []]

  return (
    <>
      <PageHead title="Phone order" note="The order is confirmed as soon as you save it." />
      <ul className="flex flex-wrap gap-2" aria-label="Restaurant">
        {list.map((r) => (
          <li key={r.id}>
            <Link href={`/orders/new?restaurant=${r.id}`} aria-current={r.id === chosen || undefined} className={`btn ${r.id === chosen ? '!border-side !bg-side text-white' : ''}`}>
              {r.name}
              {isOpen(r) ? '' : ' (closed)'}
            </Link>
          </li>
        ))}
      </ul>

      {restaurant ? (
        <CallOrderForm
          key={restaurant.id}
          restaurantId={restaurant.id}
          deliveryFee={restaurant.deliveryFee}
          minimumOrder={restaurant.minimumOrder}
          sections={sections.map((c) => ({
            id: c.id,
            name: c.name,
            items: menu.filter((i) => i.categoryId === c.id && i.available).map((i) => ({ id: i.id, name: i.name, price: i.price })),
          }))}
        />
      ) : (
        <p className="card mt-4 text-center text-muted">Choose the restaurant the caller wants.</p>
      )}
    </>
  )
}
