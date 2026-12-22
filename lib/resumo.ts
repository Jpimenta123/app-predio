import 'server-only'
import { lerCoeficientes, lerDefinicoes, lerUnidades } from './bd'
import { aumentoDoAno, contratoAtivo, contratoFuturo, hoje, rendaEm, somarDias, type Arredondamento } from './rendas'

/** Situação de hoje de cada fração, com o próximo aumento. */
export async function lerResumo() {
  const [us, ks, d] = await Promise.all([lerUnidades(), lerCoeficientes(), lerDefinicoes()])
  const dia = hoje(), ano = Number(dia.slice(0, 4))
  const linhas = us.map(u => {
    const c = contratoAtivo(u, dia)
    // O primeiro aumento ainda por entrar em vigor, este ano ou no seguinte.
    const a = c && [ano, ano + 1]
      .map(x => aumentoDoAno(c, x, y => ks.find(k => k.ano === y)?.valor ?? null, d.arredondamento as Arredondamento, dia))
      .find(x => x.tipo !== 'nao' && x.inicio > dia)
    const prox = a && a.tipo !== 'nao' ? a : undefined
    return { u, c, futuro: contratoFuturo(u, dia), atual: c && rendaEm(c, dia), prox, urgente: prox?.tipo === 'previsto' && prox.limite <= somarDias(dia, 45) }
  })
  return {
    dia, linhas,
    total: linhas.reduce((s, l) => s + (l.atual?.valor ?? 0), 0),
    futuro: linhas.reduce((s, l) => s + (l.prox?.valor ?? l.atual?.valor ?? 0), 0),
    vagas: linhas.filter(l => !l.c).length,
  }
}
export type Linha = Awaited<ReturnType<typeof lerResumo>>['linhas'][number]
