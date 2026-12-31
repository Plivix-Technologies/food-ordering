'use client'

import { useRouter } from 'next/navigation'
import { signOut } from '@/app/(partner)/partner/actions'

export function LogoutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="font-bold underline"
      onClick={async () => {
        await signOut()
        router.refresh()
      }}
    >
      Sign out
    </button>
  )
}
