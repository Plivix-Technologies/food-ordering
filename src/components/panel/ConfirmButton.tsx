'use client'

import type { ComponentProps } from 'react'

export function ConfirmButton({ question, ...props }: ComponentProps<'button'> & { question: string }) {
  return <button {...props} onClick={(event) => { if (!window.confirm(question)) event.preventDefault() }} />
}
