import { Shell } from '@/components/panel/Shell'
import { requirePartner } from '@/lib/partner'
import { signOut } from '../actions'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { account, restaurant } = await requirePartner()
  return (
    <Shell
      title={restaurant.name}
      subtitle="Restaurant panel"
      who={{ name: account.name, email: account.email }}
      signOut={signOut}
      nav={[
        { label: 'Home', href: '/partner', icon: 'home' },
        { label: 'Orders', href: '/partner/orders', icon: 'orders' },
        { label: 'Menu', href: '/partner/menu', icon: 'menu' },
        { label: 'Reports', href: '/partner/reports', icon: 'reports' },
        { label: 'Reviews', href: '/partner/reviews', icon: 'reviews' },
        { label: 'Profile and hours', href: '/partner/settings', icon: 'settings' },
        { label: 'Statements', href: '/partner/statements', icon: 'statements' },
        { label: 'Agreement', href: '/partner/agreement', icon: 'agreement' },
      ]}
    >
      {children}
    </Shell>
  )
}
