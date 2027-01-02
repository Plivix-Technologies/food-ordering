/*
 * The restaurant agreement: a template the agency edits, filled with each restaurant's own terms.
 * A change to commission or to the card fee share needs a new signature; wording changes do not.
 */
import { gbp } from './money'

export type Terms = { commissionType: 'percent' | 'fixed'; commissionValue: number; cardFeeShare: number }

// A starting text only. A lawyer should check the wording before restaurants sign it.
export const DEFAULT_TEMPLATE = `Agreement between {{agency}} (the agency) and {{restaurant}}, {{restaurant_address}} (the restaurant).

1. Service
The agency takes food orders for the restaurant through its website and passes them to the restaurant. The restaurant prepares each order and delivers it, or hands it to the customer who collects it.

2. Commission
The agency keeps {{commission}}. The delivery fee belongs to the restaurant.

3. Card fees
The restaurant pays {{card_fee_share}}% of the card processing fee on each order and the agency pays the rest.

4. Payouts
{{payout_terms}}

5. Food, allergens and licences
The restaurant is responsible for the food, its hygiene rating, allergen information and every licence it needs. No alcohol or age-restricted items are sold through the website.

6. Menu and prices
The restaurant keeps its menu, prices, opening hours and delivery area up to date.

7. Refunds and complaints
The restaurant answers complaints about its food and delivery. The agency decides on each refund.

8. Ending the agreement
Either side may end this agreement by giving 14 days' written notice. Orders already accepted are still completed and paid.`

export const PLACEHOLDERS = ['agency', 'restaurant', 'restaurant_address', 'commission', 'card_fee_share', 'payout_terms'] as const

export const unknownPlaceholders = (template: string) =>
  [...new Set([...template.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map((m) => m[1]).filter((name) => !(PLACEHOLDERS as readonly string[]).includes(name)))]

export const describeCommission = (terms: Pick<Terms, 'commissionType' | 'commissionValue'>) =>
  terms.commissionType === 'fixed' ? `${gbp(terms.commissionValue)} from each order` : `${terms.commissionValue / 100}% of the food price of each order`

export function fillTemplate(template: string, about: { agency: string; restaurant: string; address: string; payoutTerms: string }, terms: Terms) {
  const values: Record<string, string> = {
    agency: about.agency,
    restaurant: about.restaurant,
    restaurant_address: about.address || 'address to be confirmed',
    commission: describeCommission(terms),
    card_fee_share: String(terms.cardFeeShare),
    payout_terms: about.payoutTerms || 'The payout day and method are to be agreed in writing.',
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, name) => (Object.hasOwn(values, name) ? values[name] : all))
}

// The terms to be signed next: a waiting commission change, else the commission in force.
export function offeredTerms(
  r: { commissionType: Terms['commissionType']; commissionValue: number; pendingCommissionType: Terms['commissionType'] | null; pendingCommissionValue: number | null },
  cardFeeShare: number,
): Terms {
  return r.pendingCommissionType && r.pendingCommissionValue !== null
    ? { commissionType: r.pendingCommissionType, commissionValue: r.pendingCommissionValue, cardFeeShare }
    : { commissionType: r.commissionType, commissionValue: r.commissionValue, cardFeeShare }
}

export const sameTerms = (a: Terms, b: Terms) => a.commissionType === b.commissionType && a.commissionValue === b.commissionValue && a.cardFeeShare === b.cardFeeShare

export type SignatureState = 'unsigned' | 'signed' | 'changed'
export const signatureState = (signed: Terms | null | undefined, offered: Terms): SignatureState => (!signed ? 'unsigned' : sameTerms(signed, offered) ? 'signed' : 'changed')
