import type { Despesa } from './despesas.ts'
import type { Contrato, Renda, Unidade } from './rendas.ts'

export const TIPOS_OCORRENCIA = ['Tarefa', 'Queixa']
/** Uma tarefa ou uma queixa de uma fração. `onde` é o nome da fração. */
export type Ocorrencia = { id: number; onde: string; tipo: string; texto: string; data: string; resolvida_em: string | null }

export type Grupo = 'rendas' | 'obras' | 'queixas'
export type Evento = { chave: string; data: string; grupo: Grupo } & (
  | { tipo: 'entrada' | 'saida'; c: Contrato }
  /** `ant` é a renda anterior do mesmo inquilino. */
  | { tipo: 'renda' | 'carta'; c: Contrato; r: Renda; ant?: Renda }
  | { tipo: 'despesa'; d: Despesa }
  | { tipo: 'ocorrencia'; o: Ocorrencia })

/** Tudo o que aconteceu numa fração, com todos os inquilinos, do mais recente para o mais antigo. Quem ainda não entrou fica de fora. */
export function historico(u: Unidade, despesas: Despesa[], ocorrencias: Ocorrencia[], dia: string): Evento[] {
  const eventos: Evento[] = u.contratos.filter(c => !c.inicio || c.inicio <= dia).flatMap(c => [
    ...(c.inicio ? [{ chave: `e${c.id}`, data: c.inicio, grupo: 'rendas', tipo: 'entrada', c } as const] : []),
    ...[...c.rendas].sort((a, b) => a.inicio.localeCompare(b.inicio)).flatMap((r, i, rs) => [
      ...(r.data_carta ? [{ chave: `c${r.id}`, data: r.data_carta, grupo: 'rendas', tipo: 'carta', c, r, ant: rs[i - 1] } as const] : []),
      { chave: `r${r.id}`, data: r.inicio, grupo: 'rendas', tipo: 'renda', c, r, ant: rs[i - 1] } as const,
    ]),
    ...(c.fim && c.fim <= dia ? [{ chave: `s${c.id}`, data: c.fim, grupo: 'rendas', tipo: 'saida', c } as const] : []),
  ])
  for (const d of despesas) if (d.onde === u.nome) eventos.push({ chave: `d${d.id}`, data: d.data, grupo: 'obras', tipo: 'despesa', d })
  for (const o of ocorrencias) if (o.onde === u.nome) eventos.push({ chave: `o${o.id}`, data: o.data, grupo: 'queixas', tipo: 'ocorrencia', o })
  // No mesmo dia, o que está depois na lista aconteceu depois (a renda inicial vem a seguir à entrada).
  return eventos.map((e, i) => ({ e, i })).sort((a, b) => b.e.data.localeCompare(a.e.data) || b.i - a.i).map(x => x.e)
}
