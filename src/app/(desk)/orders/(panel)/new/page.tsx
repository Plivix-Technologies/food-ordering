import { eq } from 'drizzle-orm'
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
      <form className="flex flex-wrap gap-2">
        <select key={chosen} name="restaurant" defaultValue={chosen || ''} required aria-label="Restaurant" className="input !mt-0 sm:!w-80">
          <option value="" disabled>Choose the restaurant the caller wants</option>
          {list.map((r) => <option key={r.id} value={r.id}>{r.name}{isOpen(r) ? '' : ' (closed)'}</option>)}
        </select>
        <button className="btn">Show menu</button>
      </form>

      {restaurant ? (
        <CallOrderForm
          key={restaurant.id}
          restaurantId={restaurant.id}
          deliveryFee={restaurant.deliveryFee}
          minimumOrder={restaurant.minimumOrder}
          collection={restaurant.collection}
          offerPercent={restaurant.offerPercent}
          offerMinimum={restaurant.offerMinimum}
          sections={sections.map((c) => ({
            id: c.id,
            name: c.name,
            items: menu.filter((i) => i.categoryId === c.id && i.available).map((i) => ({ id: i.id, name: i.name, price: i.price, options: i.options })),
          }))}
        />
      ) : null}
    </>
  )
}
