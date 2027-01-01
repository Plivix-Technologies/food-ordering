import { asc, eq } from 'drizzle-orm'
import { ArrowUp, ForkKnife, PencilSimple, Trash } from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { ConfirmButton } from '@/components/panel/ConfirmButton'
import { PageHead } from '@/components/panel/Shell'
import { categories, db, dishes } from '@/db'
import { gbp } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { addCategory, editCategory, toggleDish } from './actions'

export default async function MenuPage() {
  const { restaurant } = await requirePartner()
  const [groups, items] = await Promise.all([
    db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(asc(categories.sort), asc(categories.id)),
    db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)).orderBy(asc(dishes.createdAt), asc(dishes.id)),
  ])

  return (
    <>
      <PageHead title="Menu" note={`${items.length} dishes. Changes show on the website straight away.`}>
        {groups.length > 0 && <Link href="/partner/menu/dish/new" className="btn btn-brand">New dish</Link>}
      </PageHead>

      <ActionForm action={addCategory} reset className="card mb-2 flex flex-wrap items-end gap-2">
        <label className="field min-w-60 flex-1">New category<input className="input" name="name" maxLength={60} placeholder="Starters, Mains, Drinks" required /></label>
        <button className="btn h-11">Add category</button>
      </ActionForm>

      {groups.length === 0 && <p className="card text-center text-muted">Add a category first, then add dishes to it.</p>}

      {groups.map((c, at) => {
        const rows = items.filter((d) => d.categoryId === c.id)
        return (
          <section key={c.id} className="card mb-2 !p-0" aria-label={c.name}>
            <ActionForm action={editCategory} className="flex flex-wrap items-center gap-2 border-b border-line px-2 py-1.5">
              <input type="hidden" name="id" value={c.id} />
              <input className="input !mt-0 w-56 !flex-none font-semibold" name="name" defaultValue={c.name} aria-label="Category name" maxLength={60} required />
              <button className="btn">Rename</button>
              <span className="mr-auto" />
              {at > 0 && <button name="intent" value="up" className="btn" aria-label={`Move ${c.name} up`}><ArrowUp size={16} /></button>}
              <ConfirmButton question={`Delete "${c.name}"${rows.length ? ` and its ${rows.length} dishes` : ''}?`} name="intent" value="delete" className="btn text-brand" formNoValidate><Trash size={16} aria-hidden />Delete</ConfirmButton>
            </ActionForm>
            {rows.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted">No dishes here yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {rows.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-2 px-2 py-1">
                    {d.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/media/${d.image}`} alt="" className="size-9 rounded-md object-cover" />
                    ) : (
                      <span className="grid size-9 place-items-center rounded-md bg-page text-muted"><ForkKnife size={16} aria-hidden /></span>
                    )}
                    <span className="min-w-40 flex-1"><span className="block text-sm font-medium">{d.name}</span><span className="line-clamp-1 text-xs text-muted">{d.description}</span></span>
                    <span className="w-20 text-right font-semibold">{gbp(d.price)}</span>
                    <ActionForm action={toggleDish}>
                      <input type="hidden" name="id" value={d.id} />
                      <input type="hidden" name="available" value={String(!d.available)} />
                      <button className={`chip h-7 w-22 cursor-pointer justify-center ${d.available ? 'bg-ok/10 text-ok' : 'bg-tint text-brand'}`} aria-label={`${d.name}: ${d.available ? 'available, mark sold out' : 'sold out, mark available'}`}>{d.available ? 'Available' : 'Sold out'}</button>
                    </ActionForm>
                    <Link href={`/partner/menu/dish/${d.id}`} className="btn h-8" aria-label={`Edit ${d.name}`}><PencilSimple size={16} /></Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </>
  )
}
