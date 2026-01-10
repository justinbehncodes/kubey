import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/react'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://kubey.app'),
  title: {
    default: 'Kubey - Multi-Cluster Kubernetes Dashboard',
    template: '%s | Kubey',
  },
  description:
    'See all your Kubernetes clusters in one place. Compare deployments, view logs, share with your team. No kubectl required.',
  keywords: [
    'kubernetes',
    'k8s',
    'dashboard',
    'multi-cluster',
    'monitoring',
    'devops',
    'deployments',
    'pods',
    'containers',
  ],
  authors: [{ name: 'Kubey' }],
  creator: 'Kubey',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://kubey.app',
    siteName: 'Kubey',
    title: 'Kubey - Multi-Cluster Kubernetes Dashboard',
    description:
      'See all your Kubernetes clusters in one place. Compare deployments, view logs, share with your team. No kubectl required.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Kubey - Multi-Cluster Kubernetes Dashboard',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kubey - Multi-Cluster Kubernetes Dashboard',
    description:
      'See all your Kubernetes clusters in one place. Compare deployments, view logs, share with your team.',
    images: ['/og-image.png'],
    creator: '@Kubey.App',
  },
  icons: {
    icon: '/images/logo.png',
    shortcut: '/images/logo.png',
    apple: '/images/logo.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider>
          <div className="relative flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
