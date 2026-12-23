import Link from 'next/link'

/** Botões lado a lado para trocar entre vistas da mesma página. */
export function Troca({ nome, vistas }: { nome: string; vistas: { nome: string; para: string; ativa: boolean }[] }) {
  return (
    <nav className="troca" aria-label={nome}>{vistas.map(v => (
      <Link key={v.para} href={v.para} scroll={false} aria-current={v.ativa ? 'page' : undefined}>{v.nome}</Link>))}</nav>
  )
}
