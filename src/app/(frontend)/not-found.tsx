import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20">
      <h1 className="text-3xl font-bold">This page does not exist</h1>
      <Link href="/" className="mt-4 inline-block font-semibold text-flame">See all restaurants</Link>
    </div>
  )
}
