import assert from 'node:assert/strict'
import test from 'node:test'
import type { Despesa } from '../lib/despesas.ts'
import { historico, type Ocorrencia } from '../lib/historico.ts'
import type { Contrato, Renda, Unidade } from '../lib/rendas.ts'

const renda = (id: number, inicio: string, valor: number, mais: Partial<Renda> = {}): Renda =>
  ({ id, inicio, valor, coeficiente: null, nota: '', data_carta: null, registo: '', pago_desde: null, ...mais })
const contrato = (id: number, inicio: string | null, fim: string | null, rendas: Renda[]): Contrato =>
  ({ id, unidade_id: 1, inquilino: `Teste ${id}`, tratamento: '', saudacao: '', morada: '', inicio, renegociacao: null, fim, notas: '', rendas })
const fracao = (contratos: Contrato[]): Unidade => ({ id: 1, letra: 'A', codigo: '', nome: '1º Esq', ordem: 1, notas: '', contratos })
const chaves = (...a: Parameters<typeof historico>) => historico(...a).map(e => e.chave)

test('junta vários inquilinos, do mais recente para o mais antigo', () => {
  const u = fracao([
    contrato(2, '2025-01-01', null, [renda(21, '2025-01-01', 500), renda(22, '2026-01-01', 510, { data_carta: '2025-11-10' })]),
    contrato(1, '2020-01-01', '2024-12-31', [renda(11, '2020-01-01', 400)]),
  ])
  assert.deepEqual(chaves(u, [], [], '2026-06-01'), ['r22', 'e2', 's1', 'e1'])
  const [aumento, entrada] = historico(u, [], [], '2026-06-01')
  assert.equal(aumento.tipo === 'renda' && aumento.ant?.valor, 500)
  assert.equal(entrada.tipo === 'entrada' && entrada.r?.valor, 500)
})

test('a renda inicial só se junta à entrada se começar no mesmo dia', () => {
  assert.deepEqual(chaves(fracao([contrato(1, '2019-05-01', null, [renda(11, '2020-01-01', 400)])]), [], [], '2026-06-01'), ['r11', 'e1'])
})

test('só entram obras, tarefas e queixas desta fração, resolvidas ou não', () => {
  const d = (id: number, onde: string): Despesa => ({ id, onde, data: '2026-02-01', descricao: 'Obra', valor: 100, anexo: null, ficheiro: null })
  const o = (id: number, onde: string, resolvida_em: string | null): Ocorrencia => ({ id, onde, tipo: 'Queixa', texto: 'Humidade', data: '2026-03-01', resolvida_em })
  assert.deepEqual(chaves(fracao([]), [d(1, '1º Esq'), d(2, 'Prédio todo')], [o(1, '1º Esq', '2026-03-05'), o(2, '1º Esq', null), o(3, '1º Dto', null)], '2026-06-01'), ['o2', 'o1', 'd1'])
})

test('quem ainda não entrou e uma saída marcada não são história', () => {
  const u = fracao([contrato(2, '2027-02-01', null, [renda(21, '2027-02-01', 600)]), contrato(1, null, '2027-01-15', [renda(11, '2025-01-01', 400)])])
  assert.deepEqual(chaves(u, [], [], '2026-12-23'), ['r11'])
})
