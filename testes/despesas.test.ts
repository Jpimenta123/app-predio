import assert from 'node:assert/strict'
import test from 'node:test'
import { descricaoDe, lerCSV, lerQR, lerTabela, lerValor, nomeDoZip, PREDIO, procurarData, procurarOnde, procurarValor } from '../lib/despesas.ts'

const LUGARES = [PREDIO, '2º andar', '1º andar', 'Loja / Papelaria', 'Garagem 1', 'Garagem 6', 'Sapataria', '1º Dto', '1º Esq', '2º Dto', '2º Esq']

test('lê valores escritos de várias maneiras', () => {
  assert.equal(lerValor('1.234,56 €'), 1234.56)
  assert.equal(lerValor('1,234.56'), 1234.56)
  assert.equal(lerValor('1.500'), 1500)
  assert.equal(lerValor('85'), 85)
  assert.equal(lerValor('85.5'), 85.5)
  assert.equal(lerValor('-20,00'), -20)
  assert.ok(Number.isNaN(lerValor('abc')))
  assert.ok(Number.isNaN(lerValor('')))
})

test('lê o código QR das faturas', () => {
  const qr = 'A:123456789*B:999999990*C:PT*D:FT*E:N*F:20250312*G:FT A/12*H:CSDF7T5H-12*I1:PT*I7:100.00*I8:23.00*N:23.00*O:123.00*Q:kLp0*R:9999'
  assert.deepEqual(lerQR(qr), { data: '2025-03-12', valor: 123, certo: true })
  assert.equal(lerQR(qr.replace('D:FT', 'D:NC'))?.valor, -123)
  assert.equal(lerQR('https://exemplo.pt'), null)
  assert.equal(lerQR(qr.replace('20250312', '20251340')), null)
})

test('encontra a data e o total no texto', () => {
  const t = 'Fatura FT 12\nVencimento: 30/04/2025\nData de emissão: 12-03-2025\nSubtotal 100,00\nTotal IVA 23,00\nTotal a pagar: 1.123,00 EUR'
  assert.equal(procurarData(t), '2025-03-12')
  assert.equal(procurarValor(t), 1123)
  assert.equal(procurarData('Almada, 5 de março de 2024'), '2024-03-05')
  assert.equal(procurarData('99/99/2024'), undefined)
  assert.equal(procurarValor('Base 100,00\nTotal 123,00 €'), 123)
  assert.equal(procurarValor('Taxa de IVA 23,00%'), undefined)
})

test('descobre o andar pelo nome', () => {
  assert.equal(procurarOnde('2º Dto/fatura.pdf', LUGARES), '2º Dto')
  assert.equal(procurarOnde('2 direito canalizador.pdf', LUGARES), '2º Dto')
  assert.equal(procurarOnde('1ºEsq_vidros.pdf', LUGARES), '1º Esq')
  assert.equal(procurarOnde('garagem 6 portão.jpg', LUGARES), 'Garagem 6')
  assert.equal(procurarOnde('Papelaria/luz.pdf', LUGARES), 'Loja / Papelaria')
  assert.equal(procurarOnde('2º andar pintura.pdf', LUGARES), '2º andar')
  assert.equal(procurarOnde('2025/12 dto.pdf', LUGARES), PREDIO)
  assert.equal(procurarOnde('limpeza escadas.pdf', LUGARES), PREDIO)
})

test('lê uma tabela', () => {
  const f = [['Despesas do prédio'], ['Data', 'Descrição', 'Andar', 'Valor'], [45728, 'Canalizador', '2º Dto', 85.5], ['01/02/2025', 'Limpeza', '', '1.200,00'], ['', 'Total', '', 1285.5], []]
  assert.deepEqual(lerTabela(f, LUGARES), [
    { data: '2025-03-12', descricao: 'Canalizador', onde: '2º Dto', valor: 85.5 },
    { data: '2025-02-01', descricao: 'Limpeza', onde: PREDIO, valor: 1200 }])
  assert.deepEqual(lerCSV('Data;Descrição;Valor\r\n01/02/2025;"Luz; escada";20,00'), [['Data', 'Descrição', 'Valor'], ['01/02/2025', 'Luz; escada', '20,00']])
  assert.deepEqual(lerTabela([['a', 'b']], LUGARES), [])
})

test('nomes dos ficheiros', () => {
  assert.equal(descricaoDe('2025/2º Dto/Arranjo_porta.pdf'), 'Arranjo porta')
  assert.equal(nomeDoZip('2\xa7 Dto/repara\x87\xc6o.pdf'), '2º Dto/reparação.pdf')
  assert.equal(nomeDoZip('2º Dto/reparação.pdf'), '2º Dto/reparação.pdf')
})
