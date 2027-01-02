// Runs once when the server starts. The 5 minute rule must work even when no screen is open.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { forwardWaiting } = await import('./lib/move-order')
  setInterval(() => void forwardWaiting().catch((error) => console.error('Could not forward waiting orders', error)), 20_000)
}
