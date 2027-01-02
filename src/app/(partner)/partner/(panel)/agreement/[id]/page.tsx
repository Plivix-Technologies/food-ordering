import { and, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHead } from '@/components/panel/Shell'
import { SignedCopy } from '@/components/panel/SignedCopy'
import { db, signatures } from '@/db'
import { requirePartner } from '@/lib/partner'

export default async function SignedAgreement({ params }: { params: Promise<{ id: string }> }) {
  const { restaurant } = await requirePartner()
  const { id } = await params
  if (!/^\d{1,9}$/.test(id)) notFound()
  const [s] = await db.select().from(signatures).where(and(eq(signatures.id, Number(id)), eq(signatures.restaurantId, restaurant.id)))
  if (!s) notFound()
  return (
    <>
      <div className="print:hidden"><PageHead title="Signed agreement"><Link href="/partner/agreement" className="btn">Agreement</Link></PageHead></div>
      <SignedCopy s={s} />
    </>
  )
}
