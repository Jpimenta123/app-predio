'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const PAGINAS = [
  { para: '/', nome: 'Prédio', tambem: ['/fracao'] },
  { para: '/aumentos', nome: 'Coeficiente e cartas', tambem: ['/cartas'] },
  { para: '/contas', nome: 'Contas', tambem: ['/despesas', '/impostos'] },
]

export function Menu() {
  const aqui = usePathname()
  return (
    <nav aria-label="Principal">{PAGINAS.map(p => {
      const ativa = aqui === p.para || p.tambem.some(t => aqui.startsWith(t))
      return <Link key={p.para} href={p.para} aria-current={ativa ? 'page' : undefined}>{p.nome}</Link>
    })}</nav>
  )
}

export function LinkDefinicoes() {
  return <Link href="/definicoes" className="definicoes" aria-current={usePathname() === '/definicoes' ? 'page' : undefined}>Definições</Link>
}
