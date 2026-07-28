import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BIS Curriculum Roadmap | خريطة المسار',
  description: 'Interactive curriculum roadmap for Business Information Systems program',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
