import { asc, desc } from 'drizzle-orm'
import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { PageHead } from '@/components/panel/Shell'
import { signedOn } from '@/components/panel/SignedCopy'
import { db, restaurants, signatures } from '@/db'
import { offeredTerms, PLACEHOLDERS, signatureState } from '@/lib/agreement'
import { getAgreement } from '@/lib/agreement-data'
import { requireAdmin } from '@/lib/staff'
import { saveAgreement } from './actions'

const states = { signed: 'Signed', changed: 'Needs a new signature', unsigned: 'Not signed' }

export default async function AgreementPage() {
  await requireAdmin()
  const [doc, all, signed] = await Promise.all([
    getAgreement(),
    db.select().from(restaurants).orderBy(asc(restaurants.name)),
    db.select().from(signatures).orderBy(desc(signatures.id)),
  ])

  return (
    <>
      <PageHead title="Agreement" note={`Version ${doc.version}. Restaurants sign it in their panel.`} />
      <div className="grid items-start gap-2 xl:grid-cols-[3fr_2fr]">
        <ActionForm action={saveAgreement} className="card grid gap-3 sm:grid-cols-2">
          <label className="field">Agency legal name<input className="input" name="agencyName" defaultValue={doc.agencyName} maxLength={100} required /></label>
          <label className="field">Restaurant&apos;s share of the card fee (%)<input className="input" name="cardFeeShare" inputMode="numeric" defaultValue={doc.cardFeeShare} /></label>
          <label className="field sm:col-span-2">Payout terms<textarea className="input" name="payoutTerms" rows={2} defaultValue={doc.payoutTerms} maxLength={500} placeholder="For example: every Monday by bank transfer for the week before." /></label>
          <label className="field sm:col-span-2">Agreement text<textarea className="input leading-relaxed" name="template" rows={20} defaultValue={doc.template} /></label>
          <p className="text-xs text-muted sm:col-span-2">These are filled in for each restaurant: {PLACEHOLDERS.map((n) => `{{${n}}}`).join(' ')}. Ask a lawyer to check the wording. A change to commission or card fee share asks restaurants to sign again; a wording change does not.</p>
          <div className="sm:col-span-2"><button className="btn btn-brand">Save agreement</button></div>
        </ActionForm>
        <section className="card">
          <h2 className="font-semibold">Restaurants</h2>
          <ul className="mt-1 divide-y divide-line text-sm">
            {all.map((r) => {
              const last = signed.find((s) => s.restaurantId === r.id)
              const state = signatureState(last, offeredTerms(r, doc.cardFeeShare))
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-2 py-1.5">
                  <Link href={`/admin/restaurants/${r.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{r.name}</Link>
                  <span className={state === 'signed' ? 'text-ok' : 'text-brand'}>{states[state]}</span>
                  {last ? <Link href={`/admin/agreement/${last.id}`} className="w-full text-xs text-muted underline">Version {last.version}, {signedOn(last.signedAt)}</Link> : null}
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}
