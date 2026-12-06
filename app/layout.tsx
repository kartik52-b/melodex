import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Anton, Inter } from 'next/font/google'
import { GlobalPlayer } from '@/components/player/global-player'
import { SiteHeader } from '@/components/site-header'
import './globals.css'

const displayFont = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton' })
const bodyFont = Inter({ subsets: ['latin'], variable: '--font-inter' })

const TITLE = 'NAUX · The aux, handled'
const DESCRIPTION =
  'Tell NAUX the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'NAUX',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
}

export const viewport: Viewport = {
  themeColor: '#101010',
  colorScheme: 'dark',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body
        className={`${displayFont.variable} ${bodyFont.variable} bg-background pb-36 font-sans text-foreground antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-cream focus:px-4 focus:py-2 focus:text-background"
        >
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <GlobalPlayer />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
