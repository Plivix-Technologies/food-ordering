import { ActionForm } from '@/components/panel/ActionForm'
import { ReviewList } from '@/components/panel/ReviewList'
import { PageHead } from '@/components/panel/Shell'
import { panelReviews } from '@/lib/report-reviews'
import { requireAdmin } from '@/lib/staff'
import { setReviewHidden } from './actions'

export default async function Reviews() {
  await requireAdmin()
  return (
    <>
      <PageHead title="Reviews" note="Hidden reviews are not shown or counted on the website." />
      <ReviewList
        rows={await panelReviews()}
        action={(r) => (
          <ActionForm action={setReviewHidden}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="hidden" value={String(!r.hidden)} />
            <button className="btn h-8">{r.hidden ? 'Show' : 'Hide'}</button>
          </ActionForm>
        )}
      />
    </>
  )
}
