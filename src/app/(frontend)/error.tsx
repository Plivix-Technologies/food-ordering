'use client'

import Link from 'next/link'

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-10 text-center">
      <h1 className="text-2xl">This page did not load</h1>
      <p className="mt-1 text-fog">Your order is still saved. Check your connection and try again.</p>
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" onClick={() => retry()} className="rounded-full bg-red px-5 py-2 font-bold text-white hover:bg-red-deep">Try again</button>
        <Link href="/" className="rounded-full border border-white/20 px-5 py-2 font-bold hover:border-white">Home</Link>
      </div>
    </div>
  )
}
