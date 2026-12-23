import 'server-only'
import { lerCoeficientes, lerOcorrencias, lerUnidades } from './bd'
import { anoDosAumentos, aumentoDoAno, contratoAtivo, contratoFuturo, hoje, porConfirmar, rendaEm, situacao } from './rendas'

/** Situação de hoje de cada fração, com o próximo aumento. */
export async function lerResumo() {
  const [us, ks, ocorrencias] = await Promise.all([lerUnidades(), lerCoeficientes(), lerOcorrencias()])
  const dia = hoje(), ano = Number(dia.slice(0, 4))
  const linhas = us.map(u => {
    const c = contratoAtivo(u, dia)
    // O primeiro aumento que o inquilino ainda não paga.
    const as = c ? [ano - 1, ano, ano + 1].map(x => aumentoDoAno(c, x, y => ks.find(k => k.ano === y)?.valor ?? null, dia)) : []
    const a = as.find(x => x.tipo !== 'nao' && (x.renda?.data_carta ? porConfirmar(x.renda) : x.inicio > dia))
    const prox = a && a.tipo !== 'nao' ? a : undefined
    const s = situacao(prox ?? { tipo: 'nao', motivo: '' }, dia), sit = s.cor === 'verde' ? { cor: '' as const, texto: '' } : s
    // Sem aumento em curso, a razão: primeiro a falta de um coeficiente, que se pode resolver.
    const razoes = as.flatMap(x => (x.tipo === 'nao' ? [x.motivo] : [])), ultimo = as.at(-1)
    const motivo = razoes.find(m => m.startsWith('Falta o coeficiente')) ?? (ultimo?.tipo === 'enviado' ? `O aumento de ${ano + 1} já está a ser pago` : razoes.at(-1)) ?? ''
    const abertas = ocorrencias.filter(o => o.onde === u.nome && !o.resolvida_em)
    // Antes de setembro, o coeficiente do ano seguinte ainda não saiu: não é uma falta.
    const faltaCoef = !prox && as.some((x, i) => x.tipo === 'nao' && x.motivo.startsWith('Falta o coeficiente') && ano - 1 + i <= anoDosAumentos(dia))
    // Ocupada, sem nada por fazer, mesmo que sem pressa, e sem saída marcada. Não quer dizer que a renda do mês foi paga.
    const emOrdem = !!c && !c.fim && !sit.texto && !faltaCoef && !abertas.length
    return { u, c, sit, motivo, faltaCoef, abertas, emOrdem, futuro: contratoFuturo(u, dia), atual: c && rendaEm(c, dia), prox }
  })
  return {
    dia, linhas, ks, ocorrencias,
    total: linhas.reduce((s, l) => s + (l.atual?.valor ?? 0), 0),
    futuro: linhas.reduce((s, l) => s + (l.prox?.valor ?? l.atual?.valor ?? 0), 0),
    vagas: linhas.filter(l => !l.c).length,
  }
}
export type Linha = Awaited<ReturnType<typeof lerResumo>>['linhas'][number]
