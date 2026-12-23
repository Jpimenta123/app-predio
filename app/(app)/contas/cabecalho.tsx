import Link from 'next/link'
import { Troca } from '../troca'
import type { Despesa } from '@/lib/despesas'
import type { Imposto } from '@/lib/impostos'

/** A dona só quer ver as contas a partir deste ano. */
export const PRIMEIRO_ANO = 2026

const SECCOES = [{ nome: 'Resumo', para: '/contas' }, { nome: 'Despesas', para: '/despesas' }, { nome: 'Impostos', para: '/impostos' }]

/** Ano pedido no endereço, ou o atual, e os anos que se podem escolher. São os mesmos nas três secções. */
export function anosDasContas(pedido: string | undefined, atual: number, despesas: Despesa[], impostos: Imposto[]) {
  const ano = /^20\d{2}$/.test(pedido ?? '') ? Number(pedido) : atual
  const desde2026 = Array.from({ length: Math.max(0, atual - PRIMEIRO_ANO + 1) }, (_, i) => PRIMEIRO_ANO + i)
  const anos = [...new Set([atual + 1, atual, ano, ...desde2026, ...[...despesas.map(d => d.data), ...impostos.map(i => i.prazo)].map(d => Number(d.slice(0, 4)))])]
  return { ano, anos: anos.sort((a, b) => b - a) }
}

export function CabecalhoContas({ seccao, ano, anos, valor, nota }: {
  seccao: '/contas' | '/despesas' | '/impostos'; ano: number; anos: number[]; valor: (ano: number) => string; nota?: string
}) {
  return (
    <>
      <div className="cab"><h1>Contas de {ano}</h1></div>
      <nav className="anos" aria-label="Anos">{anos.map(a => (
        <Link key={a} href={`${seccao}?ano=${a}`} aria-current={a === ano ? 'page' : undefined}><b>{a}</b><span>{valor(a)}</span></Link>))}</nav>
      <div className="barra">
        <Troca nome="Secções das contas" vistas={SECCOES.map(s => ({ nome: s.nome, para: `${s.para}?ano=${ano}`, ativa: s.para === seccao }))} />
        {nota && <span className="suave">{nota}</span>}
      </div>
    </>
  )
}
