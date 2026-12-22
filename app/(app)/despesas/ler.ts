import { descricaoDe, lerCSV, lerQR, lerTabela, MAX_ANEXO, nomeDoZip, PREDIO, procurar, procurarOnde, tipoReal, TIPOS, type Lido } from '@/lib/despesas'

// Tudo isto corre no browser: os ficheiros só saem do computador quando se carrega em Guardar.
export type Anexo = { nome: string; dados: Blob; marca: string }
export type Rascunho = { k: number; data: string; descricao: string; onde: string; valor: string; anexo: Anexo | null; aviso: string; certo: boolean; incluir: boolean }
type Entrada = { nome: string; bytes: Uint8Array<ArrayBuffer> }

let conta = 0
export const novo = (r: Partial<Rascunho> = {}): Rascunho =>
  ({ k: ++conta, data: '', descricao: '', onde: PREDIO, valor: '', anexo: null, aviso: '', certo: false, incluir: true, ...r })
export const numero = (n?: number) => (n === undefined ? '' : n.toFixed(2).replace('.', ','))
const ext = (n: string) => n.split('.').pop()!.toLowerCase()

async function marcaDe(b: Uint8Array<ArrayBuffer>) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('')
}

async function qrDe(tela: HTMLCanvasElement): Promise<Lido | null> {
  const { default: jsQR } = await import('jsqr')
  const c = tela.getContext('2d', { willReadFrequently: true })!
  for (let i = 0; i < 3; i++) {
    const r = jsQR(c.getImageData(0, 0, tela.width, tela.height).data, tela.width, tela.height, { inversionAttempts: 'dontInvert' })
    if (!r) return null
    const lido = lerQR(r.data)
    if (lido) return lido
    // Era outro código (por exemplo, de pagamento): tapa-o e procura outra vez.
    const p = [r.location.topLeftCorner, r.location.topRightCorner, r.location.bottomLeftCorner, r.location.bottomRightCorner]
    const x = Math.min(...p.map(q => q.x)), y = Math.min(...p.map(q => q.y))
    c.fillStyle = '#fff'
    c.fillRect(x, y, Math.max(...p.map(q => q.x)) - x, Math.max(...p.map(q => q.y)) - y)
  }
  return null
}

async function lerPDF(bytes: Uint8Array<ArrayBuffer>): Promise<Lido> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString()
  // Uma cópia, porque a biblioteca fica com os dados que recebe.
  const tarefa = pdfjs.getDocument({ data: bytes.slice() })
  try {
    const doc = await tarefa.promise
    let texto = ''
    for (let n = 1; n <= Math.min(doc.numPages, 8); n++) {
      const pag = await doc.getPage(n), base = pag.getViewport({ scale: 1 })
      const vista = pag.getViewport({ scale: Math.min(3, 2000 / Math.max(base.width, base.height)) })
      const tela = document.createElement('canvas')
      tela.width = Math.ceil(vista.width); tela.height = Math.ceil(vista.height)
      // "print" não espera pelo ecrã, e por isso continua a ler mesmo com o separador escondido.
      await pag.render({ canvas: tela, viewport: vista, intent: 'print' }).promise
      const qr = await qrDe(tela)
      if (qr) return qr
      const t = await pag.getTextContent()
      texto += t.items.map(i => ('str' in i ? i.str + (i.hasEOL ? '\n' : ' ') : '')).join('') + '\n'
    }
    // Com o valor na linha de baixo do rótulo, as quebras de linha só atrapalham.
    const lido = procurar(texto)
    return lido.valor === undefined ? { ...lido, ...procurar(texto.replace(/\n/g, ' ')) } : lido
  } finally { await tarefa.destroy() }
}

/** Lê o código QR e reduz as fotografias, que no telemóvel chegam a ter 10 MB. */
async function lerImagem(bytes: Uint8Array<ArrayBuffer>): Promise<{ lido: Lido; dados: Blob }> {
  const img = await createImageBitmap(new Blob([bytes]))
  const f = Math.min(1, 2200 / Math.max(img.width, img.height))
  const tela = document.createElement('canvas')
  tela.width = Math.round(img.width * f); tela.height = Math.round(img.height * f)
  const c = tela.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#fff'; c.fillRect(0, 0, tela.width, tela.height)
  c.drawImage(img, 0, 0, tela.width, tela.height)
  img.close()
  const dados = await new Promise<Blob | null>(r => tela.toBlob(r, 'image/jpeg', 0.82))
  if (!dados) throw new Error('imagem')
  return { lido: (await qrDe(tela)) ?? {}, dados }
}

async function abrirZip(bytes: Uint8Array): Promise<Record<string, Uint8Array>> {
  const { unzip } = await import('fflate')
  let total = 0, n = 0
  return new Promise((ok, mal) => unzip(bytes, {
    // Limites para um ZIP estragado ou malicioso não bloquear o browser.
    filter: f => !/(^|\/)(__MACOSX|\.)|\/$/.test(f.name) && ++n <= 500 && (total += f.originalSize) <= 400e6,
  }, (e, r) => (e ? mal(e) : ok(r))))
}

async function lerExcel(bytes: Uint8Array): Promise<(string | number)[][][]> {
  const z = await abrirZip(bytes)
  const xml = (n: string) => new DOMParser().parseFromString(new TextDecoder().decode(z[n]), 'application/xml')
  const textos = z['xl/sharedStrings.xml'] ? [...xml('xl/sharedStrings.xml').getElementsByTagName('si')].map(s => [...s.getElementsByTagName('t')].map(t => t.textContent).join('')) : []
  return Object.keys(z).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort().map(n =>
    [...xml(n).getElementsByTagName('row')].map(r => {
      const linha: (string | number)[] = []
      for (const c of r.getElementsByTagName('c')) {
        const letras = (c.getAttribute('r') ?? '').replace(/\d/g, '')
        const i = letras ? [...letras].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1 : linha.length
        const v = c.getElementsByTagName('v')[0]?.textContent ?? '', t = c.getAttribute('t')
        linha[i] = t === 's' ? textos[+v] ?? '' : t === 'inlineStr' ? c.textContent ?? '' : t === 'str' || t === 'e' || v === '' ? v : Number(v)
      }
      return linha
    }))
}

async function lerUm({ nome, bytes }: Entrada, lugares: string[]): Promise<Rascunho[] | string> {
  const e = ext(nome)
  if (e === 'xlsx' || e === 'csv') {
    let folhas: (string | number)[][][]
    if (e === 'xlsx') folhas = await lerExcel(bytes)
    else {
      let t = new TextDecoder().decode(bytes)
      if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(bytes)
      folhas = [lerCSV(t.replace(/^\ufeff/, ''))]
    }
    const linhas = folhas.flatMap(f => lerTabela(f, lugares))
    return linhas.length ? linhas.map(l => novo({ ...l, valor: numero(l.valor) })) : 'não encontrei colunas de descrição e valor'
  }
  if (!TIPOS[e] && !['heic', 'heif', 'webp'].includes(e)) return 'tipo de ficheiro que não sei ler'
  const marca = await marcaDe(bytes)
  let lido: Lido = {}, dados: Blob, aviso = ''
  if (e === 'pdf') {
    if (tipoReal(bytes) !== TIPOS.pdf) return 'não é um PDF válido'
    dados = new Blob([bytes], { type: TIPOS.pdf })
    try { lido = await lerPDF(bytes) } catch (x) { console.warn(x); aviso = 'Não consegui ler este PDF.' }
  } else {
    try { ({ lido, dados } = await lerImagem(bytes)) } catch { return 'o browser não consegue abrir esta imagem' }
  }
  // O que faltar pode estar no nome: "2025-03-12 Canalizador 85,00.pdf".
  const base = descricaoDe(nome)
  const noNome = base.match(/(?<![\d,.])\d+(?:\.\d{3})*,\d{2}(?!\d)/)?.[0]
  const data = lido.data ?? procurar(base).data ?? '', valor = lido.valor ?? (noNome ? Number(noNome.replace(/\./g, '').replace(',', '.')) : undefined)
  const grande = dados.size > MAX_ANEXO
  if (!aviso) aviso = lido.certo ? '' : valor === undefined || !data ? 'Preenche o que falta.' : 'Lido do texto: confirma.'
  if (grande) aviso = `${aviso} O ficheiro tem mais de 4 MB e não vai ser anexado.`.trim()
  return [novo({ data, valor: numero(valor), certo: !!lido.certo, descricao: base, onde: procurarOnde(nome, lugares), aviso, anexo: grande ? null : { nome: nome.split('/').pop()!, dados, marca } })]
}

export async function lerFicheiros(fs: File[], lugares: string[], progresso: (feito: number, total: number) => void) {
  const fila: Entrada[] = [], recusados: string[] = [], linhas: Rascunho[] = []
  for (const f of fs) fila.push({ nome: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })
  for (let i = 0; i < fila.length; i++) {
    progresso(i, fila.length)
    const x = fila[i]
    try {
      if (ext(x.nome) === 'zip') {
        const z = await abrirZip(x.bytes)
        // Os ficheiros do ZIP entram a seguir na fila, com o nome da pasta para se descobrir o andar.
        fila.splice(i + 1, 0, ...Object.entries(z).filter(([, b]) => b.length).sort(([a], [b]) => a.localeCompare(b, 'pt', { numeric: true }))
          .map(([n, b]) => ({ nome: nomeDoZip(n), bytes: b.slice() })))
        continue
      }
      const r = await lerUm(x, lugares)
      if (typeof r === 'string') recusados.push(`${x.nome}: ${r}`)
      else linhas.push(...r)
    } catch (e) {
      console.warn(e)
      recusados.push(`${x.nome}: não consegui abrir`)
    }
  }
  return { linhas, recusados }
}
