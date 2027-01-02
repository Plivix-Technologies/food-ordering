import { asc, eq } from 'drizzle-orm'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { db, dishes, restaurants } from '@/db'
import { getHome } from '@/lib/data'
import { requireAdmin } from '@/lib/staff'
import { saveSlider, saveWebsite } from './actions'

export default async function Website() {
  await requireAdmin()
  const [home, rows] = await Promise.all([
    getHome(),
    db.select({ id: dishes.id, name: dishes.name, on: dishes.showOnHome, restaurant: restaurants.name }).from(dishes).innerJoin(restaurants, eq(restaurants.id, dishes.restaurantId)).orderBy(asc(restaurants.name), asc(dishes.name)),
  ])
  const picture = (name: string, label: string, current: string | null) => (
    <div>
      <label className="field">{label}<input className="input" name={name} type="file" accept="image/jpeg,image/png,image/webp" /></label>
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/media/${current}`} alt={`Current ${label}`} className="mt-2 h-24 rounded-xl object-cover" />
      ) : null}
    </div>
  )

  return (
    <div className="max-w-3xl">
      <PageHead title="Website" note="What customers see on the home page.">
        <a href="/" target="_blank" className="btn">View website</a>
      </PageHead>
      <ActionForm action={saveWebsite} className="card mb-2 grid gap-4 sm:grid-cols-2">
        <label className="field">Brand name<input className="input" name="brandName" defaultValue={home.brandName} required /></label>
        <label className="field">Help phone number shown to customers<input className="input" name="orderPhone" type="tel" defaultValue={home.orderPhone} /></label>
        <label className="field sm:col-span-2">Headline<input className="input" name="headline" defaultValue={home.headline} required /></label>
        <label className="field sm:col-span-2">Introduction<textarea className="input" name="intro" rows={2} defaultValue={home.intro} /></label>
        {picture('bannerImage', 'Banner picture', home.bannerImage)}
        {picture('promoImage', 'Offer banner picture', home.promoImage)}
        <label className="field sm:col-span-2">Offer banner heading<input className="input" name="promoTitle" defaultValue={home.promoTitle} /></label>
        <label className="field sm:col-span-2">Offer banner text<textarea className="input" name="promoText" rows={2} defaultValue={home.promoText} /></label>
        <div className="sm:col-span-2"><button className="btn btn-brand">Save website</button></div>
      </ActionForm>
      <ActionForm action={saveSlider} className="card">
        <h2 className="font-semibold">Dishes in the big slider</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Choose up to six. With none chosen, the website picks some itself.</p>
        <div className="grid max-h-80 gap-1 overflow-y-auto sm:grid-cols-2">
          {rows.map((d) => (
            <label key={d.id} className="flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-page">
              <input type="checkbox" name="dish" value={d.id} defaultChecked={d.on} />
              <span>{d.name}<span className="block text-xs text-muted">{d.restaurant}</span></span>
            </label>
          ))}
        </div>
        <button className="btn btn-brand mt-3">Save slider</button>
      </ActionForm>
    </div>
  )
}
