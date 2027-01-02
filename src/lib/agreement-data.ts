import { createHash } from 'node:crypto'
import { desc, eq } from 'drizzle-orm'
import { agreement, db, restaurants, signatures } from '../db'
import { DEFAULT_TEMPLATE, fillTemplate, offeredTerms, signatureState } from './agreement'
import { getHome } from './data'

export async function getAgreement() {
  const [[row], home] = await Promise.all([db.select().from(agreement).limit(1), getHome()])
  return {
    agencyName: row?.agencyName || home.brandName,
    template: row?.template || DEFAULT_TEMPLATE,
    payoutTerms: row?.payoutTerms ?? '',
    cardFeeShare: row?.cardFeeShare ?? 50,
    version: row?.version ?? 1,
  }
}

export const signaturesFor = (restaurantId: number) =>
  db.select().from(signatures).where(eq(signatures.restaurantId, restaurantId)).orderBy(desc(signatures.id))

// Where one restaurant stands: what it signed last and what it would sign now.
export async function agreementFor(r: typeof restaurants.$inferSelect) {
  const [doc, history] = await Promise.all([getAgreement(), signaturesFor(r.id)])
  const offered = offeredTerms(r, doc.cardFeeShare)
  const body = fillTemplate(doc.template, { agency: doc.agencyName, restaurant: r.name, address: r.address, payoutTerms: doc.payoutTerms }, offered)
  return { doc, history, latest: history[0] ?? null, offered, body, hash: createHash('sha256').update(body).digest('hex'), state: signatureState(history[0], offered) }
}
