import { ActionForm } from '@/components/panel/ActionForm'
import { ExportLink, ListBar, pageHref, Pager } from '@/components/panel/List'
import { ReviewList } from '@/components/panel/ReviewList'
import { PageHead } from '@/components/panel/Shell'
import { reviewList } from '@/lib/admin-lists'
import { requireAdmin } from '@/lib/staff'
import { paginate, readQuery } from '@/lib/table'
import { setReviewHidden } from './actions'

export default async function Reviews({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin()
  const params = await searchParams
  const q = readQuery(params.q)
  const { rows, page, pages, total } = paginate(await reviewList(q), Number(params.page), 15)
  return (
    <>
      <PageHead title="Reviews" note="Hidden reviews are not shown or counted on the website." />
      <ListBar path="/admin/reviews" q={q} placeholder="Customer, restaurant or code">
        <ExportLink href={pageHref('/admin/export/reviews', { q })} />
      </ListBar>
      {q && total === 0 ? <p className="card text-center text-muted">No review matches.</p> : <ReviewList
        rows={rows}
        action={(r) => (
          <ActionForm action={setReviewHidden}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="hidden" value={String(!r.hidden)} />
            <button className="btn h-8">{r.hidden ? 'Show' : 'Hide'}</button>
          </ActionForm>
        )}
      />}
      <Pager page={page} pages={pages} total={total} noun="reviews" href={(n) => pageHref('/admin/reviews', { q, page: n })} />
    </>
  )
}
