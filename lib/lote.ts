import 'server-only'
import { lerCoeficientes, lerDefinicoes, lerUnidades } from './bd'
import { escreverCarta, faltaNaCarta } from './carta'
import { aumentoDoAno, contratoAtivo, dataValida, hoje, type Arredondamento } from './rendas'

export async function lerAumentos(ano: number, dataCarta = hoje()) {
  const [us, ks, d] = await Promise.all([lerUnidades(), lerCoeficientes(), lerDefinicoes()])
  const k = ks.find(x => x.ano === ano)
  const linhas = us.flatMap(u => {
    const c = contratoAtivo(u, hoje())
    if (!c) return []
    return [{ u, c, a: aumentoDoAno(c, ano, y => ks.find(x => x.ano === y)?.valor ?? null, d.arredondamento as Arredondamento, dataCarta), falta: faltaNaCarta(u, c, k) }]
  })
  return { linhas, k, d }
}

/** Cartas pedidas no endereço: ?ano=2027&c=1&c=2&data=2026-12-22 */
export async function cartasPedidas(p: URLSearchParams) {
  const ano = Number(p.get('ano')), ids = p.getAll('c').map(Number)
  const pedida = p.get('data') ?? '', dataCarta = dataValida(pedida) ? pedida : hoje()
  const { linhas, k, d } = await lerAumentos(ano, dataCarta)
  return linhas.flatMap(({ u, c, a, falta }) => {
    if (!ids.includes(c.id) || a.tipo === 'nao' || !k || falta.length) return []
    const data = a.renda?.data_carta ?? dataCarta
    return [{ nome: `${u.letra} - ${c.inquilino}`, carta: escreverCarta(d, u, c, a, k, data) }]
  })
}
