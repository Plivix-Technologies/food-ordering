import { and, asc, count, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { RestaurantFields } from '@/components/panel/RestaurantFields'
import { PageHead } from '@/components/panel/Shell'
import { signedOn } from '@/components/panel/SignedCopy'
import { cuisines, db, dishes, restaurantCuisines, restaurants, user } from '@/db'
import { describeCommission } from '@/lib/agreement'
import { agreementFor } from '@/lib/agreement-data'
import { onboardingGaps } from '@/lib/onboarding'
import { poundsInput } from '@/lib/money'
import { requireAdmin } from '@/lib/staff'
import { addLogin, deleteRestaurant, manageLogin, saveAgencySettings, saveRestaurantDetails } from '../actions'

export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  if (!/^\d{1,9}$/.test(id)) notFound()
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, Number(id)))
  if (!r) notFound()
  const [all, mine, logins, [menu], signing] = await Promise.all([
    db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name)),
    db.select().from(restaurantCuisines).where(eq(restaurantCuisines.restaurantId, r.id)),
    db.select().from(user).where(and(eq(user.restaurantId, r.id), eq(user.role, 'restaurant'))).orderBy(asc(user.email)),
    db.select({ n: count() }).from(dishes).where(eq(dishes.restaurantId, r.id)),
    agreementFor(r),
  ])
  const gaps = onboardingGaps(r, { dishes: menu.n, logins: logins.length, agreement: signing.state })
  const hidden = <input type="hidden" name="id" value={r.id} />

  return (
    <div className="max-w-3xl">
      <PageHead title={r.name} note={r.published ? 'On the website' : 'Hidden from the website'}>
        <Link href="/admin/restaurants" className="btn">All restaurants</Link>
      </PageHead>

      {gaps.length ? (
        <section className="card mb-2 border-brand">
          <h2 className="font-semibold">Still to do</h2>
          <ul className="mt-1 list-disc pl-5 text-sm">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
          <p className="mt-1 text-xs text-muted">These are warnings only. You can still show the restaurant on the website.</p>
        </section>
      ) : null}

      <ActionForm action={saveAgencySettings} className="card mb-2 grid gap-4 sm:grid-cols-2">
        {hidden}
        <h2 className="font-semibold sm:col-span-2">Agency settings</h2>
        <label className="field sm:col-span-2">Name<input className="input" name="name" defaultValue={r.name} maxLength={80} required /></label>
        <label className="field">Commission type
          <select className="input" name="commissionType" defaultValue={signing.offered.commissionType}>
            <option value="percent">Percent of food total</option>
            <option value="fixed">Fixed amount per order (£)</option>
          </select>
        </label>
        <label className="field">Commission<input className="input" name="commissionValue" inputMode="decimal" defaultValue={signing.offered.commissionType === 'fixed' ? poundsInput(signing.offered.commissionValue) : String(signing.offered.commissionValue / 100)} /></label>
        {r.pendingCommissionType ? <p className="text-sm text-brand sm:col-span-2">Waiting for a signature. Until then the restaurant stays on {describeCommission(r)}.</p> : null}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={r.published} />Show on website</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={r.featured} />List first on the home page</label>
        <div className="sm:col-span-2"><button className="btn btn-brand">Save agency settings</button></div>
      </ActionForm>

      <section className="card mb-2">
        <h2 className="font-semibold">Agreement</h2>
        {signing.history.length ? (
          <ul className="mt-1 divide-y divide-line text-sm">
            {signing.history.map((s) => (
              <li key={s.id} className="py-1.5"><Link href={`/admin/agreement/${s.id}`} className="underline">Version {s.version}, signed by {s.signerName} ({s.signerRole}) on {signedOn(s.signedAt)}</Link></li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-muted">Not signed yet. The restaurant signs it in its panel.</p>}
      </section>

      <section className="card mb-2">
        <h2 className="font-semibold">Restaurant logins</h2>
        <p className="mt-1 text-sm text-muted">They sign in at /partner to manage the menu and print orders.</p>
        <ul className="mt-1 divide-y divide-line">
          {logins.map((u) => (
            <li key={u.id} className="py-1.5">
              <ActionForm action={manageLogin} reset className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="userId" value={u.id} />
                <span className="min-w-48 flex-1"><span className="block text-sm font-medium">{u.name}</span><span className="block text-xs text-muted">{u.email}</span></span>
                <input className="input mt-0 w-48" type="password" name="password" placeholder="New password" aria-label={`New password for ${u.email}`} autoComplete="new-password" minLength={10} />
                <button className="btn" name="intent" value="password">Set password</button>
                <ConfirmButton question={`Remove the login ${u.email}?`} className="btn text-brand" name="intent" value="remove">Remove</ConfirmButton>
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm action={addLogin} reset className="mt-2 grid gap-2 border-t border-line pt-2 sm:grid-cols-3">
          {hidden}
          <label className="field">Name<input className="input" name="name" placeholder="Manager" /></label>
          <label className="field">Email<input className="input" name="email" type="email" autoComplete="off" required /></label>
          <label className="field">Password (10 or more)<input className="input" name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
          <div className="sm:col-span-3"><button className="btn">Create login</button></div>
        </ActionForm>
      </section>

      <ActionForm action={saveRestaurantDetails} className="flex flex-col gap-2">
        {hidden}
        <RestaurantFields r={r} cuisines={all} chosen={new Set(mine.map((m) => m.cuisineId))} />
        <button className="btn btn-brand">Save details</button>
      </ActionForm>

      <ActionForm action={deleteRestaurant} confirm={`Delete ${r.name}, its menu and its logins? This cannot be undone.`} className="mt-3">
        {hidden}
        <button className="btn text-brand">Delete restaurant</button>
      </ActionForm>
    </div>
  )
}
