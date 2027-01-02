import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { signedOn } from '@/components/panel/SignedCopy'
import { agreementFor } from '@/lib/agreement-data'
import { requirePartner } from '@/lib/partner'
import { signAgreement } from './actions'

const notes = { signed: 'You have signed the current terms.', changed: 'The terms changed. Please read and sign again; your old terms apply until you do.', unsigned: 'Please read and sign.' }

export default async function AgreementPage() {
  const { restaurant } = await requirePartner()
  const { state, body, hash, history } = await agreementFor(restaurant)

  return (
    <div className="flex max-w-3xl flex-col gap-2">
      <PageHead title="Agreement" note={notes[state]} />
      {state !== 'signed' ? (
        <>
          <div className="card max-h-[55vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed" tabIndex={0}>{body}</div>
          <ActionForm action={signAgreement} className="card grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="hash" value={hash} />
            <label className="field">Your full name<input className="input" name="signerName" autoComplete="name" maxLength={80} required /></label>
            <label className="field">Your role<input className="input" name="signerRole" placeholder="Owner" maxLength={60} required /></label>
            <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" name="agree" className="mt-1" required />I have read this agreement and I sign it for {restaurant.name}. I am allowed to do so.</label>
            <div className="sm:col-span-2"><button className="btn btn-brand">Sign agreement</button></div>
          </ActionForm>
        </>
      ) : null}
      {history.length ? (
        <section className="card">
          <h2 className="font-semibold">Your signed copies</h2>
          <ul className="mt-1 divide-y divide-line text-sm">
            {history.map((s) => (
              <li key={s.id} className="py-1.5"><Link href={`/partner/agreement/${s.id}`} className="underline">Version {s.version}, signed by {s.signerName} on {signedOn(s.signedAt)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
