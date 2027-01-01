'use client'

export function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="card text-center">
      <h1 className="text-lg font-semibold">This page did not load</h1>
      <p className="text-sm text-muted">Check your connection and try again. Nothing you saved earlier is lost.</p>
      <button type="button" onClick={() => retry()} className="btn btn-brand mt-2">Try again</button>
    </div>
  )
}

export function PanelLoading() {
  return <p role="status" className="card text-center text-sm text-muted">Loading…</p>
}
