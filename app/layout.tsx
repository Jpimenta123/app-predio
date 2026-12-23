import type { Metadata, Viewport } from 'next'
import { Schibsted_Grotesk } from 'next/font/google'
import './globals.css'

const letra = Schibsted_Grotesk({ subsets: ['latin'], variable: '--letra' })

export const metadata: Metadata = { title: 'Gestão do prédio', robots: { index: false, follow: false } }
export const viewport: Viewport = { themeColor: '#f2f4f7' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-PT" className={letra.variable}><body>{children}</body></html>
}
