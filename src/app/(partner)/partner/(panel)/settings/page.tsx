import { asc, eq } from 'drizzle-orm'
import { ActionForm } from '@/components/panel/ActionForm'
import { RestaurantFields } from '@/components/panel/RestaurantFields'
import { PageHead } from '@/components/panel/Shell'
import { cuisines, db, restaurantCuisines } from '@/db'
import { requirePartner } from '@/lib/partner'
import { saveSettings } from './actions'

export default async function SettingsPage() {
  const { restaurant: r } = await requirePartner()
  const [all, mine] = await Promise.all([
    db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name)),
    db.select().from(restaurantCuisines).where(eq(restaurantCuisines.restaurantId, r.id)),
  ])

  return (
    <>
      <PageHead title="Profile and hours" note="To change the restaurant's name, ask the agency." />
      <ActionForm action={saveSettings} className="flex max-w-3xl flex-col gap-4">
        <RestaurantFields r={r} cuisines={all} chosen={new Set(mine.map((m) => m.cuisineId))} />
        <button className="btn btn-brand">Save changes</button>
      </ActionForm>
    </>
  )
}
