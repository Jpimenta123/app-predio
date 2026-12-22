import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = { title: 'Gestão do prédio', robots: { index: false, follow: false } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-PT"><body>{children}</body></html>
}
