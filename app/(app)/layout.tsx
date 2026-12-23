import Link from 'next/link'
import { exigirSessao } from '@/lib/entrada'
import { sair } from '../acoes'
import { LinkDefinicoes, Menu } from './menu'

export const dynamic = 'force-dynamic'

export default async function Layout({ children }: { children: React.ReactNode }) {
  await exigirSessao()
  return (
    <>
      <header className="topo"><div>
        <Link href="/" className="marca">Gestão do prédio</Link>
        <Menu />
        <LinkDefinicoes />
        <form action={sair}><button>Sair</button></form>
      </div></header>
      <main>{children}</main>
    </>
  )
}
