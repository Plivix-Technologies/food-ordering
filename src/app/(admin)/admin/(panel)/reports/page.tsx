import { Report } from '@/components/panel/Report'
import { readPeriod, salesReport } from '@/lib/report'
import { requireAdmin } from '@/lib/staff'

export default async function Reports({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireAdmin()
  const period = readPeriod((await searchParams).period)
  return <Report data={await salesReport(period.days)} period={period.key} base="/admin/reports" agency />
}
