'use client'

import { useEffect, useState } from 'react'

// Stays false on the server and for the first page a visitor opens.
let moved = false

/* A new page slides in; the header stays where it is. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [slide] = useState(() => moved)
  useEffect(() => {
    moved = true
  }, [])
  return <div className={slide ? 'page page-in' : 'page'}>{children}</div>
}
