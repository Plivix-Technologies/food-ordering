import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { ExportLink, ListBar, pageHref, Pager } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { commissionText, restaurantList } from '@/lib/admin-lists'
import { requireAdmin } from '@/lib/staff'
import { paginate, readQuery } from '@/lib/table'
import { addRestaurant } from './actions'

export default async function Restaurants({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin()
  const params = await searchParams
  const q = readQuery(params.q)
  const { rows, page, pages, total } = paginate(await restaurantList(q), Number(params.page), 15)

  return (
    <>
      <PageHead title="Restaurants" note={`${total} records`} />
      <ActionForm action={addRestaurant} className="card mb-2 flex flex-wrap items-end gap-2">
        <label className="field min-w-60 flex-1">New restaurant<input className="input" name="name" maxLength={80} placeholder="Restaurant name" required /></label>
        <button className="btn btn-brand h-11">Add restaurant</button>
      </ActionForm>
      <ListBar path="/admin/restaurants" q={q} placeholder="Name, address, phone or postcode">
        <ExportLink href={pageHref('/admin/export/restaurants', { q })} />
      </ListBar>
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{['Name', 'Website', 'Dishes', 'Commission', ''].map((h) => <th key={h} className="px-3 py-1.5 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-1.5 font-medium">{r.name}</td>
                <td className="px-3 py-1.5"><span className={`chip ${r.published ? 'bg-ok/10 text-ok' : 'bg-page text-muted'}`}>{r.published ? 'Shown' : 'Hidden'}</span></td>
                <td className="px-3 py-1.5">{r.dishes}</td>
                <td className="px-3 py-1.5">{commissionText(r)}</td>
                <td className="px-3 py-1 text-right"><Link href={`/admin/restaurants/${r.id}`} className="btn" aria-label={`Open ${r.name}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-3 text-center text-sm text-muted">No restaurant matches.</p>}
      </div>
      <Pager page={page} pages={pages} total={total} noun="restaurants" href={(n) => pageHref('/admin/restaurants', { q, page: n })} />
    </>
  )
}
