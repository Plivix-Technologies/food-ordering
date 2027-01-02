import type { restaurants } from '@/db'
import { poundsInput } from '@/lib/money'

/* Contact, delivery and hours fields, shared by the restaurant panel and the admin panel. */
export function RestaurantFields({ r, cuisines, chosen }: { r: typeof restaurants.$inferSelect; cuisines: { id: number; name: string }[]; chosen: Set<number> }) {
  return (
    <>
      <section className="card grid gap-2 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Contact</h2>
        <label className="field">Address<input className="input" name="address" defaultValue={r.address} /></label>
        <label className="field">Phone (customers call it about allergies)<input className="input" name="phone" type="tel" defaultValue={r.phone} /></label>
        <label className="field sm:col-span-2">Cover picture<input className="input" name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        {r.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/media/${r.cover}`} alt="Current cover" className="h-20 rounded-lg object-cover sm:col-span-2" />
        ) : null}
        <fieldset className="sm:col-span-2">
          <legend className="field mb-2">Cuisines</legend>
          <div className="flex flex-wrap gap-2">
            {cuisines.map((c) => <label key={c.id} className="btn"><input type="checkbox" name="cuisine" value={c.id} defaultChecked={chosen.has(c.id)} />{c.name}</label>)}
          </div>
        </fieldset>
      </section>
      <section className="card grid gap-2 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Delivery</h2>
        <label className="field">Delivery fee (£)<input className="input" name="deliveryFee" inputMode="decimal" defaultValue={poundsInput(r.deliveryFee)} required /></label>
        <label className="field">Minimum order (£10 or more)<input className="input" name="minimumOrder" inputMode="decimal" defaultValue={poundsInput(r.minimumOrder)} required /></label>
        <label className="field">Usual delivery time (minutes)<input className="input" name="deliveryMinutes" inputMode="numeric" defaultValue={r.deliveryMinutes ?? ''} /></label>
        <label className="field">Delivery area<input className="input" name="deliveryArea" defaultValue={r.deliveryArea} /></label>
        <label className="field">Restaurant postcode<input className="input uppercase" name="postcode" defaultValue={r.postcode} placeholder="BB5 1AB" /></label>
        <label className="field">How far you deliver (miles)<input className="input" name="rangeMiles" inputMode="decimal" defaultValue={r.rangeMiles ?? ''} placeholder="3" /></label>
        <label className="field sm:col-span-2">Postcode districts (used only when no distance is set)<input className="input" name="postcodes" defaultValue={r.postcodes} placeholder="BB5, BB1, BB2" /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="collection" defaultChecked={r.collection} />Offer collection (customers pick up their own food)</label>
      </section>
      <section className="card grid gap-2 sm:grid-cols-3">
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
    </>
  )
}
