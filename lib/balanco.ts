import type { Despesa } from './despesas.ts'
import { rendasDoAno, type Imposto } from './impostos.ts'
import { contratoAtivo, type Unidade } from './rendas.ts'

const soma = (v: number[]) => v.reduce((s, x) => s + Math.round(x * 100), 0) / 100

/** Rendas de cada ano menos o que se gastou: despesas pela data, impostos pela data em que foram pagos. Do mais recente para o mais antigo. */
export function balanco(us: Unidade[], despesas: Despesa[], impostos: Imposto[], dia: string) {
  const atual = Number(dia.slice(0, 4))
  const datas = [...us.flatMap(u => u.contratos.flatMap(c => c.rendas.map(r => r.inicio))), ...despesas.map(d => d.data), ...impostos.flatMap(i => i.pago_em ?? [])]
  const primeiro = Math.min(atual, ...datas.map(d => Number(d.slice(0, 4))))
  return Array.from({ length: atual - primeiro + 1 }, (_, i) => {
    const ano = atual - i, no = (d: string | null) => !!d?.startsWith(`${ano}-`)
    const meses = Array.from({ length: 12 }, (_, m) => `${ano}-${String(m + 1).padStart(2, '0')}-28`).filter(d => d.slice(0, 7) <= dia.slice(0, 7))
    const porFracao = us.map(u => ({ ...rendasDoAno(u, ano, dia), devidos: meses.filter(d => contratoAtivo(u, d)).length }))
    const rendas = soma(porFracao.map(f => f.total)), gasto = soma(despesas.filter(d => no(d.data)).map(d => d.valor))
    const pagos = soma(impostos.filter(x => no(x.pago_em)).map(x => x.valor))
    return {
      ano, rendas, despesas: gasto, impostos: pagos, saldo: soma([rendas, -gasto, -pagos]),
      porPagar: soma(impostos.filter(x => !x.pago_em && x.valor > 0 && no(x.prazo)).map(x => x.valor)),
      /** Frações arrendadas em que falta o valor da renda nalgum mês. */
      incompletas: porFracao.filter(f => f.meses < f.devidos).length,
    }
  })
}
