import { asc } from 'drizzle-orm'
import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { PageHead } from '@/components/panel/Shell'
import { cuisines, db } from '@/db'
import { requireAdmin } from '@/lib/staff'
import { saveCuisine } from './actions'

export default async function Cuisines() {
  await requireAdmin()
  const rows = await db.select().from(cuisines).orderBy(asc(cuisines.sort), asc(cuisines.name))
  return (
    <div className="max-w-2xl">
      <PageHead title="Cuisines" note="The filters customers see above the restaurants." />
      <ActionForm action={saveCuisine} reset className="card mb-2 flex flex-wrap items-end gap-2">
        <label className="field min-w-52 flex-1">New cuisine<input className="input" name="name" maxLength={40} required /></label>
        <button className="btn btn-brand h-11">Add</button>
      </ActionForm>
      <ul className="card divide-y divide-line p-0">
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
    </div>
  )
}
