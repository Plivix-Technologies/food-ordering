import { Shell } from '@/components/panel/Shell'
import { getHome } from '@/lib/data'
import { requireAdmin } from '@/lib/staff'
import { signOut } from '../auth-actions'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [account, home] = await Promise.all([requireAdmin(), getHome()])
  return (
    <Shell
      title={home.brandName}
      subtitle="Admin"
      who={{ name: account.name, email: account.email }}
      signOut={signOut}
      nav={[
        { label: 'Home', href: '/admin', icon: 'home' },
        { label: 'Restaurants', href: '/admin/restaurants', icon: 'restaurants' },
        { label: 'Reports', href: '/admin/reports', icon: 'reports' },
        { label: 'Reviews', href: '/admin/reviews', icon: 'reviews' },
        { label: 'Payments', href: '/admin/payments', icon: 'payments' },
        { label: 'Statements', href: '/admin/statements', icon: 'statements' },
        { label: 'Agreement', href: '/admin/agreement', icon: 'agreement' },
        { label: 'Cuisines', href: '/admin/cuisines', icon: 'cuisines' },
        { label: 'Website', href: '/admin/website', icon: 'website' },
        { label: 'Staff', href: '/admin/staff', icon: 'staff' },
      ]}
    >
      {children}
    </Shell>
  )
}
