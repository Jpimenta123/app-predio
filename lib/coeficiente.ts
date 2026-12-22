// Procura o coeficiente anual em dois sites que o publicam todos os anos.
// O resultado é sempre uma sugestão: só fica gravado quando a pessoa confirma.

export type Achado = { valor: number; aviso: string; url: string }

const texto = (html: string) =>
  html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&ordm;|&#186;/g, 'º').replace(/\s+/g, ' ')

export function extrair(html: string, ano: number): { valor: number; aviso: string } | null {
  const t = texto(html)
  // O aviso para o ano N é publicado em N-1, e o número dele inclui esse ano.
  const aviso = t.match(new RegExp(`Aviso (?:do INE |INE )?n\\.?\\s?º\\s*(\\d+(?:-[A-Z])?/${ano - 1}(?:/\\d+)?)`, 'i'))
  const valor = t.match(/fixad[oa] em (\d,\d{4})/i) ?? t.match(/fixa em (\d,\d{4})/i)
  if (!aviso || !valor) return null
  const n = Number(valor[1].replace(',', '.'))
  return n > 0.9 && n < 1.2 ? { valor: n, aviso: aviso[1] } : null
}

async function ir(url: string) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12_000), cache: 'no-store' })
  if (!r.ok) throw new Error(`${r.status}`)
  return r
}

async function cuatrecasas(ano: number): Promise<Achado | null> {
  const url = `https://www.cuatrecasas.com/pt/portugal/imobiliario/art/coeficiente-atualizacao-anual-rendas-${ano}`
  const a = extrair(await (await ir(url)).text(), ano)
  return a && { ...a, url }
}

async function apcmc(ano: number): Promise<Achado | null> {
  const r = await ir(`https://apcmc.pt/wp-json/wp/v2/posts?search=rendas%20${ano}&per_page=10&_fields=link,title,content`)
  const posts = (await r.json()) as { link: string; title: { rendered: string }; content: { rendered: string } }[]
  for (const p of posts) {
    if (!/rendas/i.test(p.title.rendered) || !p.title.rendered.includes(`${ano}`)) continue
    const a = extrair(p.content.rendered, ano)
    if (a) return { ...a, url: p.link }
  }
  return null
}

export async function procurarCoeficiente(ano: number): Promise<Achado[]> {
  const r = await Promise.allSettled([cuatrecasas(ano), apcmc(ano)])
  return r.flatMap(x => (x.status === 'fulfilled' && x.value ? [x.value] : []))
}
