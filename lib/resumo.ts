import 'server-only'
import { lerCoeficientes, lerUnidades } from './bd'
import { aumentoDoAno, contratoAtivo, contratoFuturo, hoje, porConfirmar, rendaEm, situacao } from './rendas'

/** Situação de hoje de cada fração, com o próximo aumento. */
export async function lerResumo() {
  const [us, ks] = await Promise.all([lerUnidades(), lerCoeficientes()])
  const dia = hoje(), ano = Number(dia.slice(0, 4))
  const linhas = us.map(u => {
    const c = contratoAtivo(u, dia)
    // O primeiro aumento que o inquilino ainda não paga.
    const a = c && [ano - 1, ano, ano + 1]
      .map(x => aumentoDoAno(c, x, y => ks.find(k => k.ano === y)?.valor ?? null, dia))
      .find(x => x.tipo !== 'nao' && (x.renda?.data_carta ? porConfirmar(x.renda) : x.inicio > dia))
    const prox = a && a.tipo !== 'nao' ? a : undefined
    const sit = situacao(prox ?? { tipo: 'nao', motivo: '' }, dia)
    // Ocupada, sem nada para fazer agora e sem saída marcada. Não quer dizer que a renda do mês foi paga.
    const emOrdem = !!c && !c.fim && !sit.cor
    return { u, c, sit, emOrdem, confirmar: prox?.tipo === 'enviado' && !!sit.cor, futuro: contratoFuturo(u, dia), atual: c && rendaEm(c, dia), prox, urgente: prox?.tipo === 'previsto' && !!sit.cor }
  })
  return {
    dia, linhas, unidades: us,
    total: linhas.reduce((s, l) => s + (l.atual?.valor ?? 0), 0),
    futuro: linhas.reduce((s, l) => s + (l.prox?.valor ?? l.atual?.valor ?? 0), 0),
    vagas: linhas.filter(l => !l.c).length,
  }
}
export type Linha = Awaited<ReturnType<typeof lerResumo>>['linhas'][number]
