import assert from 'node:assert/strict'
import test from 'node:test'
import { dividirIMI, prestacoesIMI, rendasDoAno, situacaoImposto } from '../lib/impostos.ts'
import type { Unidade } from '../lib/rendas.ts'

test('reparte o IMI pelas prestações', () => {
  assert.deepEqual([100, 100.01, 500, 500.01].map(prestacoesIMI), [1, 2, 2, 3])
  assert.deepEqual(dividirIMI(1000, 3, 2027), [
    { prazo: '2027-05-31', valor: 333.33 }, { prazo: '2027-08-31', valor: 333.33 }, { prazo: '2027-11-30', valor: 333.34 }])
  assert.deepEqual(dividirIMI(80, 1, 2027), [{ prazo: '2027-05-31', valor: 80 }])
})

test('cores dos impostos', () => {
  const cor = (dia: string, x = {}) => situacaoImposto({ valor: 100, prazo: '2027-05-31', pago_em: null, ...x }, dia).cor
  assert.equal(cor('2027-04-30'), '')
  assert.equal(cor('2027-05-01'), 'amarelo')
  assert.equal(cor('2027-05-31'), 'amarelo')
  assert.equal(cor('2027-06-01'), 'vermelho')
  assert.equal(cor('2027-06-01', { pago_em: '2027-05-20' }), 'verde')
  assert.equal(cor('2027-06-01', { valor: -50 }), '')
})

test('soma as rendas de um ano', () => {
  const r = (inicio: string, valor: number) => ({ id: 1, inicio, valor, coeficiente: null, nota: '', data_carta: null, registo: '', pago_desde: null })
  const c = { inquilino: '', inicio: '2025-01-01', fim: '2026-09-30', rendas: [r('2025-01-01', 100), r('2026-05-01', 110.1)] }
  const u = { contratos: [c] } as unknown as Unidade
  assert.deepEqual(rendasDoAno(u, 2025, '2026-12-22'), { total: 1200, meses: 12 })
  assert.deepEqual(rendasDoAno(u, 2026, '2026-12-22'), { total: 950.5, meses: 9 })
  assert.deepEqual(rendasDoAno(u, 2026, '2026-02-10'), { total: 200, meses: 2 })
  assert.deepEqual(rendasDoAno(u, 2027, '2026-12-22'), { total: 0, meses: 0 })
})
