import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { escreverCarta } from '../lib/carta.ts'
import { lugar } from '../lib/planta.ts'
import { extrair } from '../lib/coeficiente.ts'
import { aplicar, aumentoDoAno, contratoAtivo, contratoFuturo, eurosExtenso, lerNumero, rendaEm, situacao, type Contrato, type Unidade } from '../lib/rendas.ts'

test('arredonda ao cêntimo', () => {
  assert.equal(aplicar(283.22, 1.0256), 290.47)
  assert.equal(aplicar(1200, 1.0256), 1230.72)
  assert.equal(aplicar(111.7, 1.0256), 114.56)
  assert.equal(aplicar(329.86, 1.0256), 338.3)
})

test('escreve por extenso', () => {
  const casos: [number, string][] = [
    [1, 'um euro'], [0.01, 'um cêntimo'], [100, 'cem euros'], [101.01, 'cento e um euros e um cêntimo'],
    [1000, 'mil euros'], [1200, 'mil e duzentos euros'], [1016.5, 'mil e dezasseis euros e cinquenta cêntimos'],
    [2345.14, 'dois mil trezentos e quarenta e cinco euros e catorze cêntimos'],
  ]
  for (const [v, t] of casos) assert.equal(eurosExtenso(v), t)
})

test('lê números escritos à portuguesa', () => {
  assert.equal(lerNumero('€ 1.226,88'), 1226.88)
  assert.equal(lerNumero('1226.88'), 1226.88)
  assert.ok(Number.isNaN(lerNumero('abc')))
})

const contrato = (rendas: [string, number][], fim: string | null = null) =>
  ({ fim, rendas: rendas.map(([inicio, valor], id) => ({ id, inicio, valor, coeficiente: null, nota: '', data_carta: null, registo: '' })) }) as unknown as Contrato

const coefs: Record<number, number> = { 2021: 0.9997, 2026: 1.0224, 2027: 1.0256, 2028: 1.03 }
const aum = (c: Contrato, ano: number, dia = '2026-12-22', k = coefs) => aumentoDoAno(c, ano, a => k[a] ?? null, dia)

test('regras do aumento anual', () => {
  const c = contrato([['2026-07-01', 1200]])
  const a = aum(c, 2027)
  assert.ok(a.tipo === 'previsto' && a.inicio === '2027-07-01' && a.limite === '2027-06-01' && a.valor === 1230.72)
  assert.equal(aum(c, 2026).tipo, 'nao')
  assert.equal(aum(c, 2027, undefined, {}).tipo, 'nao')
  assert.equal(aum(c, 2027, undefined, { 2027: 0.9997 }).tipo, 'nao')
  assert.equal(aum(contrato([['2026-07-01', 1200]], '2027-03-31'), 2027).tipo, 'nao')
  assert.equal(aum(contrato([['2026-07-01', 1200], ['2027-07-01', 1230.72]]), 2027).tipo, 'enviado')
})

test('carta atrasada passa para um mês que cumpre o prazo', () => {
  const c = contrato([['2026-02-01', 100]])
  const inicio = (dia: string, ano = 2027) => { const a = aum(c, ano, dia); return a.tipo === 'nao' ? a.motivo : a.inicio }
  assert.equal(inicio('2027-01-02'), '2027-02-01')
  assert.equal(inicio('2027-01-03'), '2027-03-01')
  assert.equal(inicio('2027-01-20'), '2027-03-01')
  assert.equal(inicio('2027-01-23'), '2027-03-01')
  assert.equal(inicio('2027-01-24'), '2027-04-01')
  assert.equal(inicio('2027-12-01'), 'Já não há tempo para aumentar em 2027')
  assert.equal(inicio('2027-12-01', 2028), '2028-01-01')
})

test('não salta o aumento do ano anterior', () => {
  const c = contrato([['2026-11-01', 1000]])
  assert.deepEqual(aum(c, 2028), { tipo: 'nao', motivo: 'Trata primeiro do aumento de 2027' })
  // Um ano com coeficiente que não permite aumento não bloqueia o seguinte.
  assert.equal(aum(c, 2028, undefined, { 2027: 0.9997, 2028: 1.03 }).tipo, 'previsto')
  const feito = aum(contrato([['2026-11-01', 1000], ['2027-11-01', 1025.6]]), 2028)
  assert.ok(feito.tipo === 'previsto' && feito.valor === 1056.37)
})

test('troca de inquilino marcada com antecedência', () => {
  const velho = { inquilino: 'velho', inicio: '2020-01-01', fim: '2027-01-31' }, novo = { inquilino: 'novo', inicio: '2027-02-01', fim: null }
  const u = { contratos: [novo, velho] } as unknown as Unidade
  assert.equal(contratoAtivo(u, '2027-01-31')?.inquilino, 'velho')
  assert.equal(contratoFuturo(u, '2027-01-31')?.inquilino, 'novo')
  assert.equal(contratoAtivo(u, '2027-02-01')?.inquilino, 'novo')
  assert.equal(contratoFuturo(u, '2027-02-01'), undefined)
})

test('lê o coeficiente do texto de um site', () => {
  const t = '<p>o Aviso n.&ordm; 24199/2026/2, de 1 de outubro</p><b>foi fixado em 1,0256</b>, face a 1,0224 em 2026'
  assert.deepEqual(extrair(t, 2027), { valor: 1.0256, aviso: '24199/2026/2' })
  assert.equal(extrair(t, 2028), null)
})

// Compara com as cartas verdadeiras, que só existem no computador da dona.
const originais = 'dados/cartas-originais.json'
test('cartas iguais às originais', { skip: !existsSync(originais) }, () => {
  const o = JSON.parse(readFileSync(originais, 'utf8')) as Record<string, string[]>
  const d = JSON.parse(readFileSync('dados/inicial.json', 'utf8'))
  const k = d.coeficientes.find((x: any) => x.ano === 2027)
  let n = 0
  for (const u of d.unidades) for (const c of u.contratos) {
    const a = aumentoDoAno(c, 2027, () => k.valor, '2026-12-22')
    assert.ok(a.tipo === 'previsto')
    const corpo = escreverCarta(d.definicoes, u, c, a, k, '2026-12-22').corpo.map(p => p.map(x => x.t).join(''))
    // A carta da fração P foi escrita com outras palavras nos dois últimos parágrafos.
    const ate = u.letra === 'P' ? 2 : 4
    assert.deepEqual(corpo.slice(0, ate), o[u.letra].slice(0, ate), u.letra)
    n++
  }
  assert.equal(n, 14)
})

test('põe cada fração no sítio certo do desenho', () => {
  assert.deepEqual(lugar('1º Dto'), { zona: 'andar', andar: 1, lado: 2 })
  assert.deepEqual(lugar('4º Esq'), { zona: 'andar', andar: 4, lado: 0 })
  assert.equal(lugar('Garagem').zona, 'garagem')
  assert.equal(lugar('Garagem 5').zona, 'garagem')
  assert.equal(lugar('Loja / Papelaria').zona, 'rc')
  assert.equal(lugar('Sapataria').zona, 'rc')
})

test('a renda nova só conta depois de o inquilino começar a pagar', () => {
  const c = contrato([['2026-02-01', 100], ['2027-02-01', 102.56]])
  const nova = c.rendas[1]
  assert.equal(rendaEm(c, '2027-02-10')?.valor, 102.56) // posta à mão, sem carta
  nova.data_carta = '2026-12-03'
  assert.equal(rendaEm(c, '2027-02-10')?.valor, 100)
  nova.pago_desde = '2027-01-01' // paga em janeiro a renda de fevereiro
  assert.equal(rendaEm(c, '2027-01-10')?.valor, 102.56)
  assert.equal(rendaEm(c, '2026-12-31')?.valor, 100)
})

test('cores dos prazos', () => {
  const cor = (c: Contrato, dia: string) => situacao(aumentoDoAno(c, 2027, () => 1.0256, dia), dia).cor
  // Aumento a 1 de abril: a carta tem de chegar até 2 de março.
  const porEnviar = contrato([['2026-04-01', 100]])
  assert.equal(cor(porEnviar, '2027-01-15'), '')
  assert.equal(situacao(aumentoDoAno(porEnviar, 2027, () => 1.0256, '2027-01-15'), '2027-01-15').texto, 'Enviar carta') // sem pressa, mas por fazer
  assert.equal(cor(porEnviar, '2027-01-16'), 'amarelo')
  assert.equal(cor(porEnviar, '2027-03-02'), 'amarelo')
  assert.equal(cor(porEnviar, '2027-03-03'), 'vermelho')
  const enviada = contrato([['2026-04-01', 100], ['2027-04-01', 102.56]])
  assert.equal(cor(enviada, '2027-04-20'), '') // posta à mão, sem carta
  enviada.rendas[1].data_carta = '2027-02-01'
  assert.equal(cor(enviada, '2027-02-28'), '')
  assert.equal(situacao(aumentoDoAno(enviada, 2027, () => 1.0256, '2027-02-28'), '2027-02-28').texto, 'Pagamento por confirmar')
  assert.equal(cor(enviada, '2027-03-01'), 'amarelo')
  assert.equal(cor(enviada, '2027-04-08'), 'amarelo')
  assert.equal(cor(enviada, '2027-04-09'), 'vermelho')
  enviada.rendas[1].pago_desde = '2027-04-01'
  assert.equal(cor(enviada, '2027-04-20'), 'verde')
})
