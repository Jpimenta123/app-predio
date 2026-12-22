import assert from 'node:assert/strict'
import test from 'node:test'
import { balanco } from '../lib/balanco.ts'
import type { Despesa } from '../lib/despesas.ts'
import type { Imposto } from '../lib/impostos.ts'
import type { Unidade } from '../lib/rendas.ts'

test('rendas do ano menos despesas e impostos pagos', () => {
  const r = (inicio: string, valor: number) => ({ id: 1, inicio, valor, coeficiente: null, nota: '', data_carta: null, registo: '', pago_desde: null })
  const us = [{ contratos: [{ inicio: '2020-01-01', fim: null, rendas: [r('2025-03-01', 100), r('2026-03-01', 110)] }] }] as unknown as Unidade[]
  const ds = [{ data: '2026-02-01', valor: 50.5 }, { data: '2026-04-01', valor: -10 }, { data: '2025-12-31', valor: 20 }] as Despesa[]
  const is = [{ valor: 30, prazo: '2026-05-31', pago_em: '2026-05-20' }, { valor: 40, prazo: '2026-11-30', pago_em: null }, { valor: -15, prazo: '2026-08-31', pago_em: null }] as Imposto[]
  assert.deepEqual(balanco(us, ds, is, '2026-06-10'), [
    { ano: 2026, rendas: 640, despesas: 40.5, impostos: 30, saldo: 569.5, porPagar: 40, incompletas: 0 },
    { ano: 2025, rendas: 1000, despesas: 20, impostos: 0, saldo: 980, porPagar: 0, incompletas: 1 }])
  assert.equal(balanco([], [], [], '2026-06-10').length, 1)
})
