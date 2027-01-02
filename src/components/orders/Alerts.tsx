import Link from 'next/link'

/* A line naming the orders that need someone, each one a link to it. */
export function Alerts({ label, orders, href, strong }: { label: string; orders: string[]; href: (code: string) => string; strong?: boolean }) {
  if (!orders.length) return null
  return (
    <p role="alert" className={`mb-2 rounded-xl px-4 py-2 text-sm font-semibold ${strong ? 'bg-brand text-white' : 'bg-tint'}`}>
      {label}: {orders.map((code, i) => <span key={code}>{i > 0 && ', '}<Link href={href(code)} className="underline">{code}</Link></span>)}
    </p>
  )
}
