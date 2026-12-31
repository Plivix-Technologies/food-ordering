'use client'

import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="font-bold underline"
      onClick={async () => {
        await fetch('/api/users/logout', { method: 'POST' })
        router.refresh()
      }}
    >
      Sign out
    </button>
  )
}
