import type { NextConfig } from 'next'

const config: NextConfig = {
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  // Anexos das despesas até 4 MB; o Vercel não aceita pedidos maiores do que 4,5 MB.
  experimental: { serverActions: { bodySizeLimit: '4.4mb' } },
  turbopack: { root: import.meta.dirname },
  // A página Rendas deixou de existir: as rendas estão no Prédio.
  async redirects() {
    return [{ source: '/rendas', destination: '/', permanent: false }]
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      ],
    }]
  },
}
export default config
