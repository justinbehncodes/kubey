'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { CheckCircle, Mail, ArrowRight } from 'lucide-react'

export default function PurchaseSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-20">
      <div className="mx-auto max-w-lg px-4 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
            <CheckCircle className="h-10 w-10 text-green-500" />
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Thank you for your purchase!
          </h1>

          <p className="mt-4 text-lg text-muted-foreground">
            Your license key is on its way to your email inbox.
          </p>

          <div className="mt-8 rounded-lg border border-border bg-card p-6 text-left">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Mail className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Check your email</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  We&apos;ve sent your license key to the email address you provided during checkout.
                  It may take a few minutes to arrive.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            <h3 className="font-semibold">What&apos;s next?</h3>
            <ol className="space-y-3 text-left text-sm text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                  1
                </span>
                <span>Copy your license key from the email</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                  2
                </span>
                <span>
                  Set the <code className="rounded bg-muted px-1.5 py-0.5">LICENSE_KEY</code> environment
                  variable in your Kubey deployment
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                  3
                </span>
                <span>Restart Kubey to activate your license</span>
              </li>
            </ol>
          </div>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/docs/quickstart"
              className="gradient-bg inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-medium text-white transition-all hover:opacity-90"
            >
              View Documentation
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 py-3 font-medium transition-all hover:border-primary/50 hover:bg-muted"
            >
              Back to Home
            </Link>
          </div>

          <div className="mt-8 flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <p>
              Didn&apos;t receive an email?{' '}
              <a
                href="mailto:support@kubey.app"
                className="font-medium text-primary hover:underline"
              >
                Contact support
              </a>
            </p>
            <p>
              Need to update payment or cancel?{' '}
              <Link
                href="/account"
                className="font-medium text-primary hover:underline"
              >
                Manage subscription
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
