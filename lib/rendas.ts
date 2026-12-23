// Regras de cálculo e formatação, sem dependências, para poderem ser testadas.

export type Renda = {
  id: number; inicio: string; valor: number; coeficiente: number | null; nota: string
  data_carta: string | null; registo: string
  /** Primeiro dia do mês em que o inquilino começou a pagar este valor. */
  pago_desde: string | null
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

export type Aumento =
  | { tipo: 'nao'; motivo: string }
  | {
      tipo: 'previsto' | 'enviado'
      base: Renda; inicio: string; coeficiente: number; valor: number
      /** Data em que começaria se a carta fosse a tempo. */
      habitual: string
      limite: string; renda?: Renda
    }

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date())

/** Ano dos aumentos a preparar: o coeficiente do ano seguinte sai em setembro ou outubro. */
export const anoDosAumentos = (dia: string) => Number(dia.slice(0, 4)) + (Number(dia.slice(5, 7)) >= 9 ? 1 : 0)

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

/** "10 mar", para listas em que o ano já se sabe. */
export const diaCurto = (d: string) => `${Number(d.slice(8, 10))} ${MESES[Number(d.slice(5, 7)) - 1].slice(0, 3)}`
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

/** Arredonda ao cêntimo mais próximo. Contas em inteiros para não haver erros de vírgula flutuante. */
export function aplicar(valor: number, coef: number) {
  const produto = Math.round(valor * 100) * Math.round(coef * 10000)
  return Math.floor((produto + 5000) / 10000) / 100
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

/** Contrato em vigor na data. Quem só entra mais tarde ainda não conta. */
export function contratoAtivo(u: Unidade, data: string) {
  return u.contratos.find(c => (!c.inicio || c.inicio <= data) && (!c.fim || c.fim >= data))
}
/** Próximo inquilino já registado, que entra depois da data. */
export function contratoFuturo(u: Unidade, data: string) {
  return u.contratos.filter(c => c.inicio && c.inicio > data).sort((a, b) => a.inicio!.localeCompare(b.inicio!))[0]
}

/** Um aumento comunicado por carta só conta depois de confirmado que o inquilino já o paga. */
export const porConfirmar = (r: Renda) => !!r.data_carta && !r.pago_desde

/** Renda que o inquilino paga na data. */
export function rendaEm(c: Contrato, data: string): Renda | undefined {
  return c.rendas.filter(r => !porConfirmar(r) && (r.pago_desde ?? r.inicio) <= data).sort((a, b) => b.inicio.localeCompare(a.inicio))[0]
}

const ANTECEDENCIA = 30
/** Dias a mais para o correio, quando é preciso escolher uma data nova. */
const CORREIO = 7

/**
 * Data em que o aumento de um ano pode começar, se a carta for feita em `dia`.
 * Se o prazo habitual já passou, é o primeiro dia de um mês que ainda o cumpra.
 */
function inicioPossivel(base: Renda, ano: number, dia: string) {
  const umAno = noAno(base.inicio, Number(base.inicio.slice(0, 4)) + 1)
  if (umAno > `${ano}-12-31`) return null
  const habitual = umAno < `${ano}-01-01` ? `${ano}-01-01` : umAno
  if (somarDias(habitual, -ANTECEDENCIA) >= dia) return { habitual, inicio: habitual }
  const [a, m, d] = partes(somarDias(dia, ANTECEDENCIA + CORREIO))
  const inicio = new Date(Date.UTC(a, d === 1 ? m - 1 : m, 1)).toISOString().slice(0, 10)
  return inicio.startsWith(`${ano}-`) ? { habitual, inicio } : null
}

/**
 * Atualização de um contrato num ano civil (art. 1077.º do Código Civil):
 * só um ano depois do início ou da última atualização, com 30 dias de antecedência.
 * `dia` é a data da carta.
 */
export function aumentoDoAno(c: Contrato, ano: number, coefDe: (ano: number) => number | null, dia: string): Aumento {
  const nao = (motivo: string): Aumento => ({ tipo: 'nao', motivo })
  const rendas = [...c.rendas].sort((a, b) => a.inicio.localeCompare(b.inicio))
  const i = rendas.findIndex(r => r.inicio.startsWith(`${ano}-`))
  if (i === 0) return nao(`Primeira renda fixada em ${dataCurta(rendas[0].inicio)}`)
  if (i > 0) {
    const r = rendas[i], base = rendas[i - 1]
    return {
      tipo: 'enviado', base, inicio: r.inicio, habitual: r.inicio, valor: r.valor, renda: r,
      coeficiente: r.coeficiente ?? r.valor / base.valor, limite: somarDias(r.inicio, -ANTECEDENCIA),
    }
  }
  const base = rendas.filter(r => r.inicio < `${ano}-01-01`).at(-1)
  if (!base) return nao('Sem renda registada')
  if (base !== rendas.at(-1)) return nao('Não houve aumento neste ano')

  // Sem o aumento do ano anterior, a conta partiria da renda errada.
  const anterior = coefDe(ano - 1)
  if (Number(base.inicio.slice(0, 4)) < ano - 1 && (anterior === null || anterior > 1) && inicioPossivel(base, ano - 1, dia)) {
    return nao(`Trata primeiro do aumento de ${ano - 1}`)
  }
  const quando = inicioPossivel(base, ano, dia)
  if (!quando) return nao(`Já não há tempo para aumentar em ${ano}`)
  if (c.fim && c.fim < quando.inicio) return nao(`Contrato termina em ${dataCurta(c.fim)}`)
  const coef = coefDe(ano)
  if (coef === null) return nao(`Falta o coeficiente de ${ano}`)
  // Coeficiente abaixo de 1 (como em 2021) não obriga a baixar a renda.
  if (coef <= 1) return nao('O coeficiente deste ano não permite aumento')
  return { tipo: 'previsto', base, ...quando, coeficiente: coef, valor: aplicar(base.valor, coef), limite: somarDias(quando.inicio, -ANTECEDENCIA) }
}

export type Situacao = { cor: '' | 'verde' | 'amarelo' | 'vermelho'; texto: string }
/** Classe da etiqueta de cada cor. */
export const COR = { verde: 'ok', amarelo: 'av', vermelho: 'er', '': '' }

/**
 * Cor de um aumento na data `dia`.
 * Carta por enviar: amarelo a 45 dias do limite, vermelho se já não chega a tempo.
 * Carta enviada: amarelo desde o mês anterior ao aumento (quando se paga a primeira renda nova),
 * vermelho depois do dia 8 do mês do aumento.
 * Sem cor mas com texto: falta fazer, ainda sem pressa.
 */
export function situacao(a: Aumento, dia: string): Situacao {
  if (a.tipo === 'nao') return { cor: '', texto: '' }
  if (a.tipo === 'previsto') {
    if (a.inicio !== a.habitual) return { cor: 'vermelho', texto: 'Prazo da carta passou' }
    return a.limite <= somarDias(dia, 45) ? { cor: 'amarelo', texto: 'Enviar carta' } : { cor: '', texto: 'Enviar carta' }
  }
  if (a.renda?.pago_desde) return { cor: 'verde', texto: 'Já paga' }
  if (!a.renda || !porConfirmar(a.renda)) return { cor: '', texto: '' }
  const mes = a.inicio.slice(0, 8)
  if (dia > `${mes}08`) return { cor: 'vermelho', texto: 'Pagamento em atraso' }
  return dia.slice(0, 7) >= somarDias(`${mes}01`, -1).slice(0, 7) ? { cor: 'amarelo', texto: 'Pagamento por confirmar' } : { cor: '', texto: 'Pagamento por confirmar' }
}
