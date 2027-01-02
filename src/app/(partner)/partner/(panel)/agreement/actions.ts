'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import type { FormState } from '@/components/panel/ActionForm'
import { db, restaurants, signatures } from '@/db'
import { sameTerms, offeredTerms } from '@/lib/agreement'
import { agreementFor } from '@/lib/agreement-data'
import { sendMail } from '@/lib/mail'
import { formText } from '@/lib/forms'
import { requirePartner } from '@/lib/partner'

const changedMessage = 'The agreement changed while you were reading it. Reload the page and read it again.'

export async function signAgreement(form: FormData): Promise<FormState> {
  const { account, restaurant } = await requirePartner()
  const signerName = formText(form, 'signerName', 80)
  const signerRole = formText(form, 'signerRole', 60)
  if (signerName.length < 3 || !signerRole) return { error: 'Enter your full name and your role, for example Owner.' }
  if (form.get('agree') !== 'on') return { error: 'Tick the box to agree.' }
  const now = await agreementFor(restaurant)
  if (now.state === 'signed') return { error: 'This agreement is already signed.' }
  if (form.get('hash') !== now.hash) return { error: changedMessage }
  const sent = await headers()
  const ip = (sent.get('x-forwarded-for')?.split(',')[0] ?? sent.get('x-real-ip') ?? '').trim().slice(0, 60)

  const done = await db.transaction(async (tx) => {
    // Locked, so the agency cannot change the commission between this check and the signature.
    const [r] = await tx.select().from(restaurants).where(eq(restaurants.id, restaurant.id)).for('update')
    if (!r || !sameTerms(offeredTerms(r, now.offered.cardFeeShare), now.offered)) return false
    await tx.insert(signatures).values({ restaurantId: r.id, version: now.doc.version, ...now.offered, body: now.body, signerName, signerRole, signerEmail: account.email, ip })
    // A waiting commission change starts now.
    await tx.update(restaurants).set({ commissionType: now.offered.commissionType, commissionValue: now.offered.commissionValue, pendingCommissionType: null, pendingCommissionValue: null }).where(eq(restaurants.id, r.id))
    return true
  })
  if (!done) return { error: changedMessage }
  // Each side gets its copy by email as well, once email is set up.
  for (const to of [account.email, process.env.MAIL_FROM ?? '']) void sendMail(to, `Signed agreement: ${restaurant.name}`, `${now.body}\n\nSigned by ${signerName}, ${signerRole}, ${account.email}.`)
  revalidatePath('/partner', 'layout')
  return { ok: 'Signed. Your copy is listed below.' }
}
