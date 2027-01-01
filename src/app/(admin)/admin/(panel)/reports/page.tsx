import { Report } from '@/components/panel/Report'
import { readPeriod, salesReport } from '@/lib/report'
import { requireAdmin } from '@/lib/staff'
import { readQuery } from '@/lib/table'

export default async function Reports({ searchParams }: { searchParams: Promise<{ period?: string; q?: string; page?: string; dishes?: string }> }) {
  await requireAdmin()
  const params = await searchParams
  const period = readPeriod(params.period)
  return <Report data={await salesReport(period.days, undefined, true)} period={period.key} base="/admin/reports" agency={{ q: readQuery(params.q), page: Number(params.page), dishes: Number(params.dishes) }} />
}
