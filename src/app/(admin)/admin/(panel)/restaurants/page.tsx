import { asc, count, eq } from 'drizzle-orm'
import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { db, dishes, restaurants } from '@/db'
import { gbp } from '@/lib/money'
import { requireAdmin } from '@/lib/staff'
import { addRestaurant } from './actions'

export default async function Restaurants() {
  await requireAdmin()
  const [rows, counts] = await Promise.all([
    db.select().from(restaurants).orderBy(asc(restaurants.name)),
    db.select({ id: restaurants.id, n: count(dishes.id) }).from(restaurants).leftJoin(dishes, eq(dishes.restaurantId, restaurants.id)).groupBy(restaurants.id),
  ])
  const dishCount = new Map(counts.map((c) => [c.id, c.n]))

  return (
    <>
      <PageHead title="Restaurants" note={`${rows.length} records`} />
      <ActionForm action={addRestaurant} className="card mb-4 flex flex-wrap items-end gap-3">
        <label className="field min-w-60 flex-1">New restaurant<input className="input" name="name" maxLength={80} placeholder="Restaurant name" required /></label>
        <button className="btn btn-brand h-11">Add restaurant</button>
      </ActionForm>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{['Name', 'Website', 'Dishes', 'Commission', ''].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-medium">{r.name}</td>
                <td className="p-3"><span className={`chip ${r.published ? 'bg-ok/10 text-ok' : 'bg-page text-muted'}`}>{r.published ? 'Shown' : 'Hidden'}</span></td>
                <td className="p-3">{dishCount.get(r.id) ?? 0}</td>
                <td className="p-3">{r.commissionType === 'fixed' ? `${gbp(r.commissionValue)} per order` : `${r.commissionValue / 100}%`}</td>
                <td className="p-3 text-right"><Link href={`/admin/restaurants/${r.id}`} className="btn" aria-label={`Open ${r.name}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
