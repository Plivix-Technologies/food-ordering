import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHead } from '@/components/panel/Shell'
import { SignedCopy } from '@/components/panel/SignedCopy'
import { db, signatures } from '@/db'
import { requireAdmin } from '@/lib/staff'

export default async function SignedAgreement({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  if (!/^\d{1,9}$/.test(id)) notFound()
  const [s] = await db.select().from(signatures).where(eq(signatures.id, Number(id)))
  if (!s) notFound()
  return (
    <>
      <div className="print:hidden"><PageHead title="Signed agreement"><Link href="/admin/agreement" className="btn">Agreement</Link></PageHead></div>
      <SignedCopy s={s} />
    </>
  )
}
