import type { Despesa } from './despesas.ts'
import type { Contrato, Renda, Unidade } from './rendas.ts'

export const TIPOS_OCORRENCIA = ['Tarefa', 'Queixa']
/** Uma tarefa ou uma queixa de uma fração. `onde` é o nome da fração. */
export type Ocorrencia = { id: number; onde: string; tipo: string; texto: string; data: string; resolvida_em: string | null }

/** Um título breve. O texto inteiro fica nos detalhes. */
export const curto = (t: string) => { const linha = t.split('\n')[0]; return linha.length > 60 ? `${linha.slice(0, 60).trimEnd()}…` : linha }

export type Evento = { chave: string; data: string } & (
  /** A entrada leva a renda inicial, quando começam no mesmo dia. */
  | { tipo: 'entrada'; c: Contrato; r?: Renda }
  | { tipo: 'saida'; c: Contrato }
  /** Uma renda, com a carta e o pagamento dela. `ant` é a renda anterior do mesmo inquilino. */
  | { tipo: 'renda'; c: Contrato; r: Renda; ant?: Renda }
  | { tipo: 'despesa'; d: Despesa }
  | { tipo: 'ocorrencia'; o: Ocorrencia })

/** Tudo o que aconteceu numa fração, com todos os inquilinos, do mais recente para o mais antigo. Quem ainda não entrou fica de fora. */
export function historico(u: Unidade, despesas: Despesa[], ocorrencias: Ocorrencia[], dia: string): Evento[] {
  const eventos: Evento[] = u.contratos.filter(c => !c.inicio || c.inicio <= dia).flatMap(c => {
    const rendas = [...c.rendas].sort((a, b) => a.inicio.localeCompare(b.inicio)), inicial = rendas[0]?.inicio === c.inicio ? rendas[0] : undefined
    return [
      ...(c.inicio ? [{ chave: `e${c.id}`, data: c.inicio, tipo: 'entrada', c, r: inicial } as const] : []),
      ...rendas.flatMap((r, i) => (r === inicial ? [] : [{ chave: `r${r.id}`, data: r.inicio, tipo: 'renda', c, r, ant: rendas[i - 1] } as const])),
      ...(c.fim && c.fim <= dia ? [{ chave: `s${c.id}`, data: c.fim, tipo: 'saida', c } as const] : []),
    ]
  })
  for (const d of despesas) if (d.onde === u.nome) eventos.push({ chave: `d${d.id}`, data: d.data, tipo: 'despesa', d })
  for (const o of ocorrencias) if (o.onde === u.nome) eventos.push({ chave: `o${o.id}`, data: o.data, tipo: 'ocorrencia', o })
  // No mesmo dia, o que está depois na lista aconteceu depois.
  return eventos.map((e, i) => ({ e, i })).sort((a, b) => b.e.data.localeCompare(a.e.data) || b.i - a.i).map(x => x.e)
}
