'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Check, Github, Coffee, Heart, X, Twitter, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://nszxqkqiwoglzvanrhsi.supabase.co'
const STRIPE_PRICE_PRO = process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO
const STRIPE_PRICE_HOSTED = process.env.NEXT_PUBLIC_STRIPE_PRICE_HOSTED

const freePlans = [
  {
    name: 'Community',
    price: 'Free',
    period: 'forever',
    description: 'Perfect for small teams and personal projects.',
    features: [
      { text: 'Up to 6 clusters', included: true },
      { text: 'Unlimited users', included: true },
      { text: 'Cross-cluster comparison', included: true },
      { text: 'Real-time monitoring', included: true },
      { text: 'Pod log streaming', included: true },
      { text: 'Basic authentication', included: true },
      { text: 'OAuth (GitHub/Google)', included: false },
      { text: 'Admin panel', included: false },
    ],
    cta: 'Get Started',
    ctaLink: '/docs/quickstart',
    highlight: true,
  },
]

const paidPlans = [
  {
    name: 'Pro',
    price: '$29',
    period: '/month',
    description: 'For growing teams who self-host.',
    features: [
      { text: 'Unlimited clusters', included: true },
      { text: 'Unlimited users', included: true },
      { text: 'Everything in Community', included: true },
      { text: 'OAuth (GitHub/Google)', included: true },
      { text: 'Admin panel', included: true },
      { text: 'Email support', included: true },
    ],
    cta: 'Subscribe',
    ctaLink: '#checkout',
    priceId: STRIPE_PRICE_PRO,
    highlight: true,
  },
  {
    name: 'Hosted',
    price: '$99',
    period: '/month',
    description: 'We host it for you. No infrastructure hassle.',
    features: [
      { text: 'Unlimited clusters', included: true },
      { text: 'Everything in Pro', included: true },
      { text: 'Fully managed hosting', included: true },
      { text: 'Automatic backups', included: true },
      { text: '99.9% uptime SLA', included: true },
      { text: 'Priority support', included: true },
    ],
    cta: 'Subscribe',
    ctaLink: '#checkout',
    priceId: STRIPE_PRICE_HOSTED,
    highlight: false,
  },
  {
    name: 'Enterprise',
    price: 'Contact',
    period: '',
    description: 'For organizations with advanced security needs.',
    features: [
      { text: 'Everything in Hosted', included: true },
      { text: 'Unlimited clusters', included: true },
      { text: 'SSO/SAML integration', included: true },
      { text: 'Audit logging', included: true },
      { text: 'Custom integrations', included: true },
      { text: 'Dedicated support', included: true },
      { text: 'On-premise deployment', included: true },
    ],
    cta: 'Contact',
    ctaLink: 'https://x.com/kubeyapp',
    highlight: false,
  },
]

export default function PricingPage() {
  const [activeTab, setActiveTab] = useState<'free' | 'paid'>('free')
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const plans = activeTab === 'free' ? freePlans : paidPlans

  const handleCheckout = async (priceId: string | undefined, planName: string) => {
    if (!priceId) {
      alert('Checkout not available. Please contact support.')
      return
    }

    setLoadingPlan(planName)

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          successUrl: `${window.location.origin}/purchase/success`,
          cancelUrl: `${window.location.origin}/pricing`,
        }),
      })

      const data = await response.json()

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error(data.error || 'Failed to create checkout session')
      }
    } catch (error) {
      console.error('Checkout error:', error)
      alert('Failed to start checkout. Please try again.')
    } finally {
      setLoadingPlan(null)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
        </div>

        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Simple, <span className="gradient-text">transparent</span> pricing
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Start free with up to 6 clusters. Upgrade when you need more power,
              clusters, or enterprise features.
            </p>

            {/* Tabs */}
            <div className="mt-10 flex justify-center">
              <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1">
                <button
                  onClick={() => setActiveTab('free')}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-6 py-2 text-sm font-medium transition-all',
                    activeTab === 'free'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {activeTab === 'free' && (
                    <span className="h-2 w-2 rounded-full bg-primary" />
                  )}
                  Free
                </button>
                <button
                  onClick={() => setActiveTab('paid')}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-6 py-2 text-sm font-medium transition-all',
                    activeTab === 'paid'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {activeTab === 'paid' && (
                    <span className="h-2 w-2 rounded-full bg-primary" />
                  )}
                  Paid
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="pb-20 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className={cn(
            'grid gap-6',
            activeTab === 'free' ? 'max-w-md mx-auto' : 'md:grid-cols-3'
          )}>
            {plans.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className={cn(
                  'relative flex flex-col rounded-2xl border p-6',
                  plan.highlight
                    ? 'border-primary bg-gradient-to-br from-primary/5 to-transparent shadow-lg'
                    : 'border-border bg-card'
                )}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="gradient-bg rounded-full px-4 py-1 text-sm font-medium text-white">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="text-center">
                  <h2 className="text-2xl font-bold">{plan.name}</h2>
                  <div className="mt-4">
                    <span className="text-5xl font-bold">{plan.price}</span>
                    <span className="ml-1 text-muted-foreground">{plan.period}</span>
                  </div>
                  <p className="mt-4 text-muted-foreground">{plan.description}</p>
                </div>

                <ul className="mt-8 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex items-center gap-3">
                      <div className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                        feature.included ? 'bg-primary/10' : 'bg-muted'
                      )}>
                        {feature.included ? (
                          <Check className="h-3 w-3 text-primary" />
                        ) : (
                          <X className="h-3 w-3 text-muted-foreground" />
                        )}
                      </div>
                      <span className={cn('text-sm', !feature.included && 'text-muted-foreground')}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  {'priceId' in plan && plan.priceId ? (
                    <button
                      onClick={() => handleCheckout(plan.priceId as string, plan.name)}
                      disabled={loadingPlan === plan.name}
                      className={cn(
                        'block w-full rounded-lg py-3 text-center font-medium transition-all disabled:opacity-70',
                        plan.highlight
                          ? 'gradient-bg text-white hover:opacity-90'
                          : 'border border-border bg-card hover:border-primary/50 hover:bg-muted'
                      )}
                    >
                      {loadingPlan === plan.name ? (
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processing...
                        </span>
                      ) : (
                        plan.cta
                      )}
                    </button>
                  ) : plan.highlight ? (
                    <Link
                      href={plan.ctaLink}
                      className="gradient-bg block w-full rounded-lg py-3 text-center font-medium text-white transition-all hover:opacity-90"
                    >
                      {plan.cta}
                    </Link>
                  ) : plan.ctaLink.startsWith('/') ? (
                    <Link
                      href={plan.ctaLink}
                      className="block w-full rounded-lg border border-border bg-card py-3 text-center font-medium transition-all hover:border-primary/50 hover:bg-muted"
                    >
                      {plan.cta}
                    </Link>
                  ) : (
                    <a
                      href={plan.ctaLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full rounded-lg border border-border bg-card py-3 text-center font-medium transition-all hover:border-primary/50 hover:bg-muted"
                    >
                      {plan.cta}
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Support section */}
      <section className="border-t border-border py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-pink-500/10">
              <Heart className="h-8 w-8 text-pink-500" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Support the project
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Kubey is open source. If you find it useful, consider
              supporting development through Buy Me a Coffee or starring on GitHub.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a
                href="https://buymeacoffee.com/kubey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFDD00] px-6 py-3 font-medium text-black transition-all hover:bg-[#FFDD00]/90"
              >
                <Coffee className="h-5 w-5" />
                Buy me a coffee
              </a>
              <a
                href="https://github.com/justinbehncodes/kubey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-all hover:border-primary/50 hover:bg-muted"
              >
                <Github className="h-5 w-5" />
                Star on GitHub
              </a>
              <a
                href="https://x.com/kubeyapp"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-all hover:border-primary/50 hover:bg-muted"
              >
                <Twitter className="h-5 w-5" />
                Follow on X
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border bg-muted/30 py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Frequently asked questions
            </h2>
          </motion.div>

          <div className="mt-12 space-y-8">
            {[
              {
                q: 'What counts as a cluster?',
                a: 'Each Kubernetes context in your kubeconfig counts as one cluster. Community supports up to 6, Cloud supports up to 10, and Pro/Enterprise offer unlimited clusters.',
              },
              {
                q: 'Do you collect any data?',
                a: "For self-hosted tiers (Community, Pro, Enterprise), no data is collected. For Cloud tier, we only store what&apos;s needed to run the service. Your cluster data never leaves your infrastructure.",
              },
              {
                q: 'When will paid tiers be available?',
                a: "We&apos;re finalizing Pro and Cloud tiers. Join our Discord to be notified when they launch and get early access.",
              },
              {
                q: 'Can I use Kubey in production?',
                a: 'Absolutely. Kubey is designed for production use. It only requires read access to your clusters and runs as a separate service without affecting your workloads.',
              },
              {
                q: 'What if I need more than 6 clusters now?',
                a: 'Join our Discord and reach out! We can discuss early access to Pro or Cloud tiers, or custom Enterprise arrangements.',
              },
            ].map((faq, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.1 }}
                className="rounded-lg border border-border bg-card p-6"
              >
                <h3 className="text-lg font-semibold">{faq.q}</h3>
                <p className="mt-2 text-muted-foreground">{faq.a}</p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-12 text-center"
          >
            <p className="text-muted-foreground">
              Have more questions?{' '}
              <a
                href="https://discord.gg/726QDBQv8s"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline"
              >
                Ask on Discord
              </a>
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
