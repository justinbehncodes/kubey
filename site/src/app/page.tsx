import { Hero } from '@/components/marketing/Hero'
import { FeatureGrid } from '@/components/marketing/FeatureGrid'
import { ComparisonDemo } from '@/components/marketing/ComparisonDemo'
import { WhoItsFor } from '@/components/marketing/WhoItsFor'
import { CTASection } from '@/components/marketing/CTASection'

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeatureGrid />
      <ComparisonDemo />
      <WhoItsFor />
      <CTASection />
    </>
  )
}
