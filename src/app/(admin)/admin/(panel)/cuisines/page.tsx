import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { ExportLink, ListBar, pageHref, Pager } from '@/components/panel/List'
import { PageHead } from '@/components/panel/Shell'
import { cuisineList } from '@/lib/admin-lists'
import { requireAdmin } from '@/lib/staff'
import { paginate, readQuery } from '@/lib/table'
import { saveCuisine } from './actions'

export default async function Cuisines({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin()
  const params = await searchParams
  const q = readQuery(params.q)
  const { rows, page, pages, total } = paginate(await cuisineList(q), Number(params.page), 15)
  return (
    <div className="max-w-2xl">
      <PageHead title="Cuisines" note="The filters customers see above the restaurants." />
      <ActionForm action={saveCuisine} reset className="card mb-2 flex flex-wrap items-end gap-2">
        <label className="field min-w-52 flex-1">New cuisine<input className="input" name="name" maxLength={40} required /></label>
        <button className="btn btn-brand h-11">Add</button>
      </ActionForm>
      <ListBar path="/admin/cuisines" q={q} placeholder="Cuisine name">
        <ExportLink href={pageHref('/admin/export/cuisines', { q })} />
      </ListBar>
      <ul className="card divide-y divide-line p-0">
        {rows.length === 0 && <li className="p-3 text-center text-sm text-muted">No cuisine matches.</li>}
        {rows.map((c) => (
          <li key={c.id} className="px-3 py-1.5">
            <ActionForm action={saveCuisine} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input className="input mt-0 min-w-40 flex-1" name="name" defaultValue={c.name} aria-label="Cuisine name" maxLength={40} required />
              <button className="btn" name="intent" value="save">Rename</button>
              <ConfirmButton question={`Delete the cuisine ${c.name}?`} className="btn text-brand" name="intent" value="delete" formNoValidate>Delete</ConfirmButton>
            </ActionForm>
          </li>
        ))}
      </ul>
      <Pager page={page} pages={pages} total={total} noun="cuisines" href={(n) => pageHref('/admin/cuisines', { q, page: n })} />
    </div>
  )
}
