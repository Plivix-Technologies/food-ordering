'use client'

import { useState, useTransition } from 'react'
import { moveOrder } from '@/app/(agency)/agency/actions'
import type { Status } from '@/lib/flow'

export function OrderActions({ id, code, status }: { id: number; code: string; status: Status }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)
  if (status === 'delivered' || status === 'cancelled') return null

  const move = (to: Status) =>
    start(async () => {
      setError('')
      try {
        setError((await moveOrder(id, to)).error || '')
      } catch {
        setError('That did not save. Check your connection and try again.')
      }
    })
  const main = 'flex-1 rounded-full bg-amber py-3 font-extrabold hover:bg-amber-deep disabled:opacity-50'
  const quiet = 'rounded-full border border-line px-5 py-3 font-bold hover:border-ink disabled:opacity-50'

  return (
    <>
      <p role="alert" className="mt-2 text-sm font-bold text-rust">{error}</p>
      {cancelling ? (
        <div className="flex items-center gap-2">
          <span className="flex-1 text-sm font-bold">Cancel order {code}?</span>
          <button type="button" disabled={pending} onClick={() => move('cancelled')} className="rounded-full bg-rust px-5 py-3 font-bold text-white">Yes, cancel</button>
          <button type="button" onClick={() => setCancelling(false)} className={quiet}>Keep</button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button type="button" disabled={pending} onClick={() => move(status === 'new' ? 'confirmed' : 'delivered')} className={main}>
            {status === 'new' ? 'Confirm order' : 'Mark delivered'}
          </button>
          <button type="button" disabled={pending} onClick={() => setCancelling(true)} className={quiet}>Cancel</button>
        </div>
      )}
    </>
  )
}
