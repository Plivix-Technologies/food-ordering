'use client'

import { type ReactNode, startTransition, useActionState, useEffect, useRef } from 'react'

export type FormState = { error?: string; ok?: string }

/*
 * A form that shows what the server said. What was typed stays when saving fails.
 * `confirm` asks before sending; `reset` empties the form after success.
 */
export function ActionForm({ action, children, className, confirm, reset }: { action: (form: FormData) => Promise<FormState>; children: ReactNode; className?: string; confirm?: string; reset?: boolean }) {
  const form = useRef<HTMLFormElement>(null)
  const [state, run, pending] = useActionState(async (_: FormState, data: FormData) => action(data), {})

  useEffect(() => {
    if (reset && state.ok) form.current?.reset()
  }, [state, reset])

  return (
    <form
      ref={form}
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        if (confirm && !window.confirm(confirm)) return
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter)
        startTransition(() => run(data))
      }}
    >
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      {state.error ? <p role="alert" className="w-full basis-full text-sm font-medium text-brand">{state.error}</p> : null}
      {state.ok ? <p role="status" className="w-full basis-full text-sm font-medium text-ok">{state.ok}</p> : null}
    </form>
  )
}
