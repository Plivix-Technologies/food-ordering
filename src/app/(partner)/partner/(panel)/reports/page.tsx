import { Report } from '@/components/panel/Report'
import { requirePartner } from '@/lib/partner'
import { readPeriod, salesReport } from '@/lib/report'

export default async function Reports({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const { restaurant } = await requirePartner()
  const period = readPeriod((await searchParams).period)
  return <Report data={await salesReport(period.days, restaurant.id)} period={period.key} base="/partner/reports" />
}
