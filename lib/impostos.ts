import { contratoAtivo, rendaEm, somarDias, type Situacao, type Unidade } from './rendas.ts'

export const TIPOS_IMPOSTO = ['IMI', 'IRS', 'AIMI', 'Imposto do Selo', 'Outro']
/** `ano` é o ano a que o imposto respeita; `prazo` é quando se paga. */
export type Imposto = { id: number; tipo: string; ano: number; descricao: string; valor: number; prazo: string; pago_em: string | null; anexo: string | null; ficheiro: string | null }

/** O IMI e o IRS pagam-se no ano seguinte àquele a que respeitam. */
export const anoDoImposto = (tipo: string, anoPagamento: number) => (tipo === 'IMI' || tipo === 'IRS' ? anoPagamento - 1 : anoPagamento)

/** Número habitual de prestações do IMI: até 100 €, uma; até 500 €, duas; acima disso, três. */
export const prestacoesIMI = (total: number) => (total <= 100 ? 1 : total <= 500 ? 2 : 3)

const PRAZOS_IMI: Record<number, string[]> = { 1: ['05-31'], 2: ['05-31', '11-30'], 3: ['05-31', '08-31', '11-30'] }
/** Reparte o valor pelas datas habituais; os cêntimos que sobram ficam na última prestação. */
export function dividirIMI(total: number, n: number, anoPagamento: number) {
  const cent = Math.round(total * 100), parte = Math.floor(cent / n)
  return PRAZOS_IMI[n].map((d, i) => ({ prazo: `${anoPagamento}-${d}`, valor: (i === n - 1 ? cent - parte * (n - 1) : parte) / 100 }))
}

/** Data habitual de pagamento, para sugerir no formulário. */
export const prazoHabitual = (tipo: string, anoPagamento: number) =>
  tipo === 'IRS' ? `${anoPagamento}-08-31` : tipo === 'AIMI' ? `${anoPagamento}-09-30` : ''

export function situacaoImposto(i: Pick<Imposto, 'valor' | 'prazo' | 'pago_em'>, dia: string): Situacao {
  if (i.pago_em) return { cor: 'verde', texto: i.valor < 0 ? 'Recebido' : 'Pago' }
  // Um reembolso é dinheiro a receber: não há prazo a cumprir.
  if (i.valor < 0) return { cor: '', texto: 'A receber' }
  if (i.prazo < dia) return { cor: 'vermelho', texto: 'Prazo passou' }
  return i.prazo <= somarDias(dia, 30) ? { cor: 'amarelo', texto: 'Pagar em breve' } : { cor: '', texto: 'Por pagar' }
}

/** Rendas de uma fração num ano, mês a mês, até hoje. É uma estimativa: conta a renda em vigor, não o que entrou no banco. */
export function rendasDoAno(u: Unidade, ano: number, dia: string) {
  let cent = 0, meses = 0
  for (let m = 1; m <= 12; m++) {
    const mes = `${ano}-${String(m).padStart(2, '0')}`
    if (mes > dia.slice(0, 7)) break
    const c = contratoAtivo(u, `${mes}-28`), r = c && rendaEm(c, `${mes}-28`)
    if (r) { cent += Math.round(r.valor * 100); meses++ }
  }
  return { total: cent / 100, meses }
}
