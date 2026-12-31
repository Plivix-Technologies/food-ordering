import { and, asc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { categories, db, dishes } from '@/db'
import { poundsInput } from '@/lib/money'
import { requirePartner } from '@/lib/partner'
import { deleteDish, saveDish } from '../../actions'

export default async function DishPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { restaurant } = await requirePartner()
  const groups = await db.select().from(categories).where(eq(categories.restaurantId, restaurant.id)).orderBy(asc(categories.sort), asc(categories.id))
  if (groups.length === 0) redirect('/partner/menu')

  let dish: typeof dishes.$inferSelect | undefined
  if (id !== 'new') {
    if (!/^\d{1,9}$/.test(id)) notFound()
    ;[dish] = await db.select().from(dishes).where(and(eq(dishes.id, Number(id)), eq(dishes.restaurantId, restaurant.id)))
    if (!dish) notFound()
  }

  return (
    <>
      <PageHead title={dish ? dish.name : 'New dish'}>
        <Link href="/partner/menu" className="btn">Back to menu</Link>
      </PageHead>
      <ActionForm action={saveDish} className="card grid max-w-3xl gap-4 sm:grid-cols-2">
        {dish ? <input type="hidden" name="id" value={dish.id} /> : null}
        <label className="field">Name<input className="input" name="name" defaultValue={dish?.name} maxLength={80} required /></label>
        <label className="field">Category
          <select className="input" name="categoryId" defaultValue={dish?.categoryId}>
            {groups.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field">Price (£)<input className="input" name="price" inputMode="decimal" defaultValue={dish ? poundsInput(dish.price) : ''} placeholder="4.50" required /></label>
        <label className="field">Picture (JPG, PNG or WebP, up to 5 MB)<input className="input" name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label className="field sm:col-span-2">Description<textarea className="input" name="description" rows={3} maxLength={300} defaultValue={dish?.description} /></label>
        {dish?.image ? (
          <div className="flex items-center gap-3 sm:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/${dish.image}`} alt="" className="size-24 rounded-xl object-cover" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeImage" />Remove this picture</label>
          </div>
        ) : null}
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="available" defaultChecked={dish ? dish.available : true} />Available to order</label>
        <div className="sm:col-span-2"><button className="btn btn-brand">Save dish</button></div>
      </ActionForm>
      {dish ? (
        <ActionForm action={deleteDish} confirm={`Delete "${dish.name}" from your menu?`} className="mt-4">
          <input type="hidden" name="id" value={dish.id} />
          <button className="btn text-brand">Delete dish</button>
        </ActionForm>
      ) : null}
    </>
  )
}
