'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const PAGINAS = [
  { para: '/', nome: 'Prédio', tambem: '/fracao' },
  { para: '/rendas', nome: 'Rendas' },
  { para: '/aumentos', nome: 'Aumentos e cartas', tambem: '/cartas' },
  { para: '/despesas', nome: 'Despesas' },
  { para: '/impostos', nome: 'Impostos' },
  { para: '/definicoes', nome: 'Definições' },
]

export function Menu() {
  const aqui = usePathname()
  return (
    <nav aria-label="Principal">{PAGINAS.map(p => {
      const ativa = aqui === p.para || (!!p.tambem && aqui.startsWith(p.tambem))
      return <Link key={p.para} href={p.para} aria-current={ativa ? 'page' : undefined}>{p.nome}</Link>
    })}</nav>
  )
}
