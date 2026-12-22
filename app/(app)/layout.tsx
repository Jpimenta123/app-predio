import Link from 'next/link'
import { exigirSessao } from '@/lib/entrada'
import { sair } from '../acoes'

export const dynamic = 'force-dynamic'

export default async function Layout({ children }: { children: React.ReactNode }) {
  await exigirSessao()
  return (
    <>
      <header className="topo"><div>
        <b>Gestão do prédio</b>
        <Link href="/">Prédio</Link><Link href="/rendas">Rendas</Link><Link href="/aumentos">Aumentos e cartas</Link><Link href="/definicoes">Definições</Link>
        <form action={sair}><button className="mini">Sair</button></form>
      </div></header>
      <main>{children}</main>
    </>
  )
}
