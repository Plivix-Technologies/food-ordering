'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'

export function LoginForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      const response = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
      })
      if (response.ok) router.refresh()
      else setError('Wrong email or password.')
    } catch {
      setError('Could not sign in. Check your internet connection.')
    }
    setSending(false)
  }

  const field = 'mt-1 w-full rounded-2xl border border-line bg-white px-4 py-3 font-normal outline-none focus:border-ink'
  return (
    <main className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-4xl">Restaurant sign in</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl bg-white p-6 shadow-soft">
        <label className="block font-bold">Email<input name="email" type="email" autoComplete="username" required className={field} /></label>
        <label className="block font-bold">Password<input name="password" type="password" autoComplete="current-password" required className={field} /></label>
        <p role="alert" className="text-sm font-bold text-rust">{error}</p>
        <button type="submit" disabled={sending} className="w-full rounded-full bg-amber py-3.5 font-extrabold hover:bg-amber-deep disabled:opacity-60">Sign in</button>
      </form>
    </main>
  )
}
