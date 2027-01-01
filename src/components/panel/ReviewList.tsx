import type { ReactNode } from 'react'
import { Stars } from '@/components/Stars'
import type { panelReviews } from '@/lib/report-reviews'

export function ReviewList({ rows, action }: { rows: Awaited<ReturnType<typeof panelReviews>>; action?: (row: { id: number; hidden: boolean }) => ReactNode }) {
  if (!rows.length) return <p className="card text-center text-muted">No reviews yet. Customers can leave one after their order arrives.</p>
  return (
    <ul className="card divide-y divide-line !p-0">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2"><Stars rating={r.rating} /><strong>{r.customer}</strong><span className="text-muted">{r.restaurant}, order {r.code}</span>{r.hidden && <span className="chip bg-line">Hidden</span>}</p>
            {r.comment && <p>{r.comment}</p>}
          </div>
          {action?.(r)}
        </li>
      ))}
    </ul>
  )
}
