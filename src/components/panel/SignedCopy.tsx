import type { signatures } from '@/db'
import { PrintButton } from './PrintButton'

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/London' })
export const signedOn = (date: Date) => when.format(date)

// The text exactly as it was signed, with who signed it. Prints or saves as a PDF from the browser.
export function SignedCopy({ s }: { s: typeof signatures.$inferSelect }) {
  return (
    <article className="card max-w-3xl">
      <div className="whitespace-pre-wrap text-sm leading-relaxed">{s.body}</div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 border-t border-line pt-2 text-sm">
        <dt className="text-muted">Signed by</dt><dd>{s.signerName}, {s.signerRole} ({s.signerEmail})</dd>
        <dt className="text-muted">Date and time</dt><dd>{signedOn(s.signedAt)} (UK time)</dd>
        <dt className="text-muted">Agreement version</dt><dd>{s.version}</dd>
        <dt className="text-muted">IP address</dt><dd>{s.ip || 'Not recorded'}</dd>
      </dl>
      <div className="mt-3 print:hidden"><PrintButton /></div>
    </article>
  )
}
