export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const geist = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'GBP Autopilot',
  description: 'SEO-focused automation for local contractors.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-black font-sans">
        {children}
        <Toaster position="top-right" toastOptions={{ style: { borderRadius: '12px', fontWeight: 500 } }} />
      </body>
    </html>
  )
}
