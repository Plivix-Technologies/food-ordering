import { ReviewList } from '@/components/panel/ReviewList'
import { PageHead } from '@/components/panel/Shell'
import { requirePartner } from '@/lib/partner'
import { panelReviews } from '@/lib/report-reviews'

export default async function Reviews() {
  const { restaurant } = await requirePartner()
  return (
    <>
      <PageHead title="Reviews" note="What customers wrote after their order." />
      <ReviewList rows={await panelReviews(restaurant.id)} />
    </>
  )
}
