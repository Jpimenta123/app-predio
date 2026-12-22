import { dataValida, MESES } from './rendas.ts'

export type Despesa = { id: number; data: string; descricao: string; onde: string; valor: number; anexo: string | null; ficheiro: string | null }
/** O que se conseguiu ler de um ficheiro. `certo`: veio do código QR da fatura. */
export type Lido = { data?: string; valor?: number; certo?: boolean }

export const PREDIO = 'Prédio todo'
export const MAX_ANEXO = 4 * 1024 * 1024
export const TIPOS: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }

/** Confirma pelo conteúdo, e não pelo nome, que é mesmo um PDF, JPG ou PNG. */
export function tipoReal(b: Uint8Array): string | null {
  const c = (...x: number[]) => x.every((v, i) => b[i] === v)
  return c(0x25, 0x50, 0x44, 0x46) ? TIPOS.pdf : c(0xff, 0xd8, 0xff) ? TIPOS.jpg : c(0x89, 0x50, 0x4e, 0x47) ? TIPOS.png : null
}

/** Lê "1.234,56", "1,234.56", "1.500" (mil e quinhentos), "-20 €". */
export function lerValor(s: string): number {
  let t = s.replace(/€|eur(os)?/gi, '').replace(/\s/g, '')
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  else t = t.replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : NaN
}

/** Código QR obrigatório nas faturas portuguesas: "A:nif*…*D:FT*…*F:20250312*…*O:123.45*…" */
export function lerQR(s: string): Lido | null {
  const c = new Map(s.split('*').map(p => [p.slice(0, p.indexOf(':')), p.slice(p.indexOf(':') + 1)] as const))
  const f = c.get('F') ?? '', total = Number(c.get('O'))
  const data = `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6, 8)}`
  if (!c.has('A') || !/^\d{8}$/.test(f) || !dataValida(data) || !c.get('O') || !Number.isFinite(total)) return null
  // Uma nota de crédito devolve dinheiro.
  return { data, valor: c.get('D') === 'NC' ? -Math.abs(total) : total, certo: true }
}

export const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function procurarData(texto: string): string | undefined {
  const t = simples(texto), max = new Date().getFullYear() + 1
  const achadas: { i: number; d: string }[] = []
  const junta = (i: number, a: string, m: number, d: string) => {
    const iso = `${a}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}`
    if (dataValida(iso) && +a >= 2000 && +a <= max) achadas.push({ i, d: iso })
  }
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})(?!\d)/g)) junta(m.index, m[3], +m[2], m[1])
  for (const m of t.matchAll(/(?<!\d)(20\d{2})[\/.-](\d{1,2})[\/.-](\d{1,2})(?!\d)/g)) junta(m.index, m[1], +m[2], m[3])
  const meses = MESES.map(simples)
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})\s*(?:de\s+)?([a-z]{3,9})\.?\s*(?:de\s+)?(20\d{2})(?!\d)/g)) {
    const k = meses.findIndex(x => x === m[2] || x.slice(0, 3) === m[2])
    if (k >= 0) junta(m.index, m[3], k + 1, m[1])
  }
  achadas.sort((a, b) => a.i - b.i)
  // A data de emissão vale mais do que a de vencimento ou de um período.
  const emissao = achadas.find(x => /(emissao|data d[ao] (fatura|factura|documento|recibo)|data:?)\s*:?\s*$/.test(t.slice(Math.max(0, x.i - 30), x.i)))
  return (emissao ?? achadas[0])?.d
}

const QUANTIA = String.raw`(-?\d{1,3}(?:[ .]\d{3})+[.,]\d{2}|-?\d+[.,]\d{2})(?!\d|[.,]\d|\s*%)`
export function procurarValor(texto: string): number | undefined {
  const t = simples(texto)
  const depois = (rotulo: string) => [...t.matchAll(new RegExp(String.raw`(?<![a-z])(?:${rotulo})[^\d\n-]{0,40}?${QUANTIA}`, 'g'))].map(m => lerValor(m[1])).filter(n => n > 0)
  for (const r of ['(?:total|valor|montante|importancia) a (?:pagar|debitar)', 'total (?:do documento|da fatura|da factura|geral|final|com iva|c/ ?iva)|valor total', 'total']) {
    const v = depois(r)
    if (v.length) return Math.max(...v)
  }
}

export const procurar = (texto: string): Lido => ({ data: procurarData(texto), valor: procurarValor(texto) })

/** Descobre o andar pelo nome da pasta ou do ficheiro ("2º Dto/fatura.pdf", "Garagem 6 portão.pdf"). */
export function procurarOnde(texto: string, lugares: string[]): string {
  const norma = (s: string) => ` ${simples(s.replace(/[º°ª]/g, 'o')).replace(/[^a-z0-9]+/g, ' ').trim()} `
    .replace(/(\d) ?o? ?(direito|drt|dir|dto|dt|esquerdo|esq|andar)(?= )/g, (_, n, l) => `${n} ${l === 'andar' ? l : l[0] === 'd' ? 'dto' : 'esq'}`)
  const t = norma(texto)
  // Os nomes mais longos primeiro; "Loja / Papelaria" responde por qualquer das partes.
  return [...lugares].sort((a, b) => b.length - a.length).find(l => l.split('/').some(p => t.includes(norma(p)))) ?? PREDIO
}

/** Nome do ficheiro transformado em descrição. */
export const descricaoDe = (nome: string) =>
  nome.split('/').pop()!.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)

const COLUNAS = {
  data: /^(data|dia)\b/, descricao: /descri|despesa|fornecedor|designa|assunto/, onde: /andar|frac|local|onde/, valor: /valor|total|montante|importancia|custo|preco/,
}
export type LinhaTabela = { data: string; descricao: string; onde: string; valor: number }

/** Transforma as linhas de uma folha em despesas, encontrando o cabeçalho. */
export function lerTabela(linhas: (string | number)[][], lugares: string[]): LinhaTabela[] {
  for (let i = 0; i < Math.min(linhas.length, 20); i++) {
    const cab = Array.from(linhas[i] ?? [], x => simples(String(x ?? '')).trim())
    const col = Object.fromEntries(Object.entries(COLUNAS).map(([k, r]) => [k, cab.findIndex(x => r.test(x))]))
    if (col.descricao < 0 || col.valor < 0) continue
    return linhas.slice(i + 1).flatMap(l => {
      const cel = (k: string) => (col[k] < 0 ? '' : l[col[k]] ?? '')
      const descricao = String(cel('descricao')).trim(), v = cel('valor'), d = cel('data')
      const valor = typeof v === 'number' ? Math.round(v * 100) / 100 : lerValor(v)
      if (!descricao || !valor || /^(sub)?total\b/i.test(descricao)) return []
      // O Excel guarda as datas como número de dias desde 1900.
      const serie = typeof d === 'number' ? d : /^\d{5}$/.test(d) ? Number(d) : NaN
      const data = serie > 36000 && serie < 80000 ? new Date(Math.round((Math.floor(serie) - 25569) * 864e5)).toISOString().slice(0, 10) : procurarData(String(d)) ?? ''
      return [{ data, descricao: descricao.slice(0, 200), onde: procurarOnde(String(cel('onde')), lugares), valor }]
    })
  }
  return []
}

export function lerCSV(t: string): string[][] {
  const linha1 = t.slice(0, t.indexOf('\n') + 1 || undefined)
  const sep = [';', '\t', ','].sort((a, b) => linha1.split(b).length - linha1.split(a).length)[0]
  const out: string[][] = [[]]
  let c = '', aspas = false
  for (let i = 0; i < t.length; i++) {
    const x = t[i]
    if (aspas) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += x; i++ } else aspas = false }
    else if (x === '"' && !c) aspas = true
    else if (x === sep) { out.at(-1)!.push(c); c = '' }
    else if (x === '\n') { out.at(-1)!.push(c); c = ''; out.push([]) }
    else if (x !== '\r') c += x
  }
  out.at(-1)!.push(c)
  return out
}

const CP850: Record<string, string> = {
  '\x80': 'Ç', '\x82': 'é', '\x83': 'â', '\x85': 'à', '\x87': 'ç', '\x88': 'ê', '\x90': 'É', '\x93': 'ô', '\xa0': 'á', '\xa1': 'í', '\xa2': 'ó', '\xa3': 'ú',
  '\xa6': 'ª', '\xa7': 'º', '\xb5': 'Á', '\xb7': 'À', '\xc6': 'ã', '\xc7': 'Ã', '\xe0': 'Ó', '\xe4': 'õ', '\xe5': 'Õ', '\xf8': '°',
}
/** Os ZIP feitos no Windows guardam os acentos numa codificação antiga. */
export const nomeDoZip = (n: string) =>
  /[\x80-\x9f\xa7\xa0]/.test(n) && !/[^\x00-\xff]/.test(n) ? n.replace(/[\x80-\xff]/g, x => CP850[x] ?? x) : n
