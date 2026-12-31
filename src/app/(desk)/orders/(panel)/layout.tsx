import { Shell } from '@/components/panel/Shell'
import { requireStaff } from '@/lib/staff'
import { signOut } from '../actions'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const account = await requireStaff()
  return (
    <Shell
      title="Dastarkhwan"
      subtitle="Order desk"
      who={{ name: account.name, email: account.email }}
      signOut={signOut}
      nav={[
        { label: 'Orders', href: '/orders', icon: 'orders' },
        { label: 'Phone order', href: '/orders/new', icon: 'phone' },
      ]}
    >
      {children}
    </Shell>
  )
}
