import type { Metadata } from 'next'
import { HowItWorks } from '@/components/HowItWorks'
import { getHome } from '@/lib/data'

export async function generateMetadata(): Promise<Metadata> {
  return { title: `How it works | ${(await getHome()).brandName}` }
}

export default function HowItWorksPage() {
  return <HowItWorks page />
}
