'use client'

import { Star } from '@phosphor-icons/react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { submitReview } from '@/app/(frontend)/order/[token]/actions'

export function ReviewForm({ token }: { token: string }) {
  const router = useRouter()
  const [rating, setRating] = useState(0)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      const result = await submitReview({ token, rating, comment: new FormData(event.currentTarget).get('comment') })
      if (result.error) setError(result.error)
      else router.refresh()
    } catch {
      setError('Your review did not send. Try again.')
    }
    setSending(false)
  }

  return (
    <form onSubmit={send}>
      <fieldset>
        <legend className="font-bold">How was your food?</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer text-flame has-focus-visible:outline-2">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} out of 5`} />
              <Star size={30} weight={n <= rating ? 'fill' : 'regular'} aria-hidden />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-2 block text-sm font-bold">Comment <span className="font-normal text-fog">(optional)</span>
        <textarea name="comment" rows={2} maxLength={300} className="mt-1 w-full rounded-xl border border-white/10 bg-card2 px-3 py-2 font-normal outline-none focus:border-white" />
      </label>
      <p role="alert" className="mt-1 text-sm font-bold text-flame empty:hidden">{error}</p>
      <button type="submit" disabled={sending || !rating} className="mt-2 rounded-full bg-red px-5 py-2 text-sm font-extrabold text-white hover:bg-red-deep disabled:bg-card2 disabled:text-fog">Send review</button>
    </form>
  )
}
