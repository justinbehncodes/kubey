import { Hero } from '@/components/marketing/Hero'
import { FeatureGrid } from '@/components/marketing/FeatureGrid'
import { ComparisonDemo } from '@/components/marketing/ComparisonDemo'
import { WhoItsFor } from '@/components/marketing/WhoItsFor'
import { Testimonials } from '@/components/marketing/Testimonials'
import { CTASection } from '@/components/marketing/CTASection'

export default function HomePage() {
  return (
    <>
      <Hero />
      <ComparisonDemo />
      <FeatureGrid />
      <WhoItsFor />
      <Testimonials />
      <CTASection />
    </>
  )
}
