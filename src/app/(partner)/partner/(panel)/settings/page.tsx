import { asc, eq } from 'drizzle-orm'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { cuisines, db, restaurantCuisines } from '@/db'
import { poundsInput } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { saveSettings } from './actions'

export default async function SettingsPage() {
  const { restaurant: r } = await requirePartner()
  const [all, mine] = await Promise.all([
    db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name)),
    db.select().from(restaurantCuisines).where(eq(restaurantCuisines.restaurantId, r.id)),
  ])
  const chosen = new Set(mine.map((m) => m.cuisineId))

  return (
    <>
      <PageHead title="Profile and hours" note="To change the restaurant's name, ask the agency." />
      <ActionForm action={saveSettings} className="max-w-3xl space-y-4">
        <section className="card grid gap-4 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">Contact</h2>
          <label className="field">Address<input className="input" name="address" defaultValue={r.address} /></label>
          <label className="field">Phone (not shown to customers)<input className="input" name="phone" type="tel" defaultValue={r.phone} /></label>
          <label className="field sm:col-span-2">Cover picture<input className="input" name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          {r.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/media/${r.cover}`} alt="Current cover" className="h-32 rounded-xl object-cover sm:col-span-2" />
          ) : null}
          <fieldset className="sm:col-span-2">
            <legend className="field mb-2">Cuisines</legend>
            <div className="flex flex-wrap gap-2">
              {all.map((c) => (
                <label key={c.id} className="btn"><input type="checkbox" name="cuisine" value={c.id} defaultChecked={chosen.has(c.id)} />{c.name}</label>
              ))}
            </div>
          </fieldset>
        </section>
        <section className="card grid gap-4 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">Delivery</h2>
          <label className="field">Delivery fee (£)<input className="input" name="deliveryFee" inputMode="decimal" defaultValue={poundsInput(r.deliveryFee)} required /></label>
          <label className="field">Minimum order (£)<input className="input" name="minimumOrder" inputMode="decimal" defaultValue={poundsInput(r.minimumOrder)} required /></label>
          <label className="field">Usual delivery time (minutes)<input className="input" name="deliveryMinutes" inputMode="numeric" defaultValue={r.deliveryMinutes ?? ''} /></label>
          <label className="field">Delivery area<input className="input" name="deliveryArea" defaultValue={r.deliveryArea} /></label>
        </section>
        <section className="card grid gap-4 sm:grid-cols-3">
          <h2 className="font-semibold sm:col-span-3">Opening hours</h2>
          <label className="field">Opens<input className="input" name="opensAt" type="time" defaultValue={r.opensAt} required /></label>
          <label className="field">Closes<input className="input" name="closesAt" type="time" defaultValue={r.closesAt} required /></label>
          <label className="field">Right now
            <select className="input" name="availability" defaultValue={r.availability}>
              <option value="auto">Follow opening hours</option>
              <option value="open">Open now</option>
              <option value="closed">Closed now</option>
            </select>
          </label>
        </section>
        <button className="btn btn-brand">Save changes</button>
      </ActionForm>
    </>
  )
}
