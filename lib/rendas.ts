// Regras de cálculo e formatação, sem dependências, para poderem ser testadas.

export type Renda = {
  id: number; inicio: string; valor: number; coeficiente: number | null; nota: string
  data_carta: string | null; registo: string
}
export type Contrato = {
  id: number; unidade_id: number; inquilino: string; tratamento: string; saudacao: string; morada: string
  inicio: string | null; renegociacao: string | null; fim: string | null; notas: string; rendas: Renda[]
}
export type Unidade = {
  id: number; letra: string; codigo: string; nome: string; ordem: number; notas: string; contratos: Contrato[]
}
export type Coeficiente = {
  ano: number; valor: number; aviso: string; data_aviso: string | null; dr_numero: string; data_dr: string | null
}
export type Arredondamento = 'proximo' | 'cima'

export type Aumento =
  | { tipo: 'nao'; motivo: string }
  | {
      tipo: 'previsto' | 'enviado'
      base: Renda; inicio: string; coeficiente: number; valor: number
      limite: string; renda?: Renda
    }

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())

export function dataValida(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return !isNaN(+d) && d.toISOString().slice(0, 10) === s
}

const partes = (iso: string) => iso.split('-').map(Number) as [number, number, number]

export function somarDias(iso: string, dias: number) {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** Mesmo dia e mês noutro ano (29 de fevereiro passa a 1 de março). */
export function noAno(iso: string, ano: number) {
  const [, m, d] = partes(iso)
  return new Date(Date.UTC(ano, m - 1, d)).toISOString().slice(0, 10)
}

export const dataCurta = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—')

export function dataExtenso(iso: string) {
  const [a, m, d] = partes(iso)
  return `${d} de ${MESES[m - 1]} de ${a}`
}
export function mesAno(iso: string, desvio = 0) {
  const [a, m] = partes(iso)
  const n = a * 12 + (m - 1) + desvio
  return `${MESES[n % 12]} de ${Math.floor(n / 12)}`
}
export function diaMes(iso: string) {
  const [, m, d] = partes(iso)
  return `${d} de ${MESES[m - 1]}`
}

export function euros(v: number) {
  const [i, c] = v.toFixed(2).split('.')
  return `${i.replace(/\B(?=(\d{3})+$)/g, '.')},${c}`
}
export const coefTexto = (c: number) => c.toFixed(4).replace('.', ',')
export const percentagem = (c: number) => `${((c - 1) * 100).toFixed(2).replace('.', ',')}%`

/** Aceita "1.226,88", "1226,88" e "1226.88". Devolve NaN se não for um número. */
export function lerNumero(s: string) {
  let t = s.replace(/[€\s]/g, '')
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN
}

/** Contas em inteiros para não haver erros de vírgula flutuante. */
export function aplicar(valor: number, coef: number, modo: Arredondamento = 'proximo') {
  const produto = Math.round(valor * 100) * Math.round(coef * 10000)
  return (modo === 'cima' ? Math.ceil(produto / 10000) : Math.floor((produto + 5000) / 10000)) / 100
}

const UNID = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove']
const DEZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
const CEM = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']

function inteiroExtenso(n: number): string {
  if (n < 20) return UNID[n]
  if (n < 100) return DEZ[Math.floor(n / 10)] + (n % 10 ? ` e ${UNID[n % 10]}` : '')
  if (n === 100) return 'cem'
  if (n < 1000) return CEM[Math.floor(n / 100)] + (n % 100 ? ` e ${inteiroExtenso(n % 100)}` : '')
  if (n >= 1_000_000) throw new Error('Valor demasiado alto para escrever por extenso')
  const mil = Math.floor(n / 1000), r = n % 1000
  const inicio = mil === 1 ? 'mil' : `${inteiroExtenso(mil)} mil`
  if (!r) return inicio
  return inicio + (r < 100 || r % 100 === 0 ? ' e ' : ' ') + inteiroExtenso(r)
}

export function eurosExtenso(v: number) {
  const total = Math.round(v * 100), e = Math.floor(total / 100), c = total % 100
  const pe = `${inteiroExtenso(e)} ${e === 1 ? 'euro' : 'euros'}`
  const pc = `${inteiroExtenso(c)} ${c === 1 ? 'cêntimo' : 'cêntimos'}`
  return c === 0 ? pe : e === 0 ? pc : `${pe} e ${pc}`
}

/** Contrato em vigor na data. Um contrato futuro já conta se não houver outro. */
export function contratoAtivo(u: Unidade, data: string) {
  return u.contratos.find(c => !c.fim || c.fim >= data)
}

export function rendaEm(c: Contrato, data: string): Renda | undefined {
  return c.rendas.filter(r => r.inicio <= data).sort((a, b) => b.inicio.localeCompare(a.inicio))[0]
}

/**
 * Atualização de um contrato num ano civil (art. 1077.º do Código Civil):
 * só um ano depois do início ou da última atualização, com 30 dias de antecedência.
 */
export function aumentoDoAno(c: Contrato, ano: number, coef: number | null, modo: Arredondamento): Aumento {
  const rendas = [...c.rendas].sort((a, b) => a.inicio.localeCompare(b.inicio))
  const i = rendas.findIndex(r => r.inicio.startsWith(`${ano}-`))
  if (i === 0) return { tipo: 'nao', motivo: `Primeira renda fixada em ${dataCurta(rendas[0].inicio)}` }
  if (i > 0) {
    const r = rendas[i], base = rendas[i - 1]
    return {
      tipo: 'enviado', base, inicio: r.inicio, valor: r.valor, renda: r,
      coeficiente: r.coeficiente ?? r.valor / base.valor, limite: somarDias(r.inicio, -30),
    }
  }
  const base = rendas.filter(r => r.inicio < `${ano}-01-01`).at(-1)
  if (!base) return { tipo: 'nao', motivo: 'Sem renda registada' }
  const inicio = noAno(base.inicio, ano)
  if (c.fim && c.fim < inicio) return { tipo: 'nao', motivo: `Contrato termina em ${dataCurta(c.fim)}` }
  if (coef === null) return { tipo: 'nao', motivo: `Falta o coeficiente de ${ano}` }
  // Coeficiente abaixo de 1 (como em 2021) não obriga a baixar a renda.
  if (coef <= 1) return { tipo: 'nao', motivo: 'O coeficiente deste ano não permite aumento' }
  return { tipo: 'previsto', base, inicio, coeficiente: coef, valor: aplicar(base.valor, coef, modo), limite: somarDias(inicio, -30) }
}
