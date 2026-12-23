import 'server-only'
import type { Definicoes } from './carta'
import type { Despesa } from './despesas'
import type { Imposto } from './impostos'
import type { Ocorrencia } from './historico'
import type { Coeficiente, Unidade } from './rendas'

type Linha = Record<string, any>
export type Consulta = (sql: string, params?: unknown[]) => Promise<Linha[]>
type BD = { q: Consulta; tx: <T>(f: (q: Consulta) => Promise<T>) => Promise<T> }

const ESQUEMA = [
  `create table if not exists unidades (
    id serial primary key, letra text not null default '', codigo text not null default '',
    nome text not null, ordem int not null default 0, notas text not null default '')`,
  `create table if not exists contratos (
    id serial primary key, unidade_id int not null references unidades(id) on delete cascade,
    inquilino text not null, tratamento text not null default 'Ex.mo Senhor', saudacao text not null default 'Exmo. Senhor,',
    morada text not null default '', inicio date, renegociacao date, fim date, notas text not null default '')`,
  `create table if not exists rendas (
    id serial primary key, contrato_id int not null references contratos(id) on delete cascade,
    inicio date not null, valor numeric(10,2) not null check (valor > 0), coeficiente numeric(6,4),
    nota text not null default '', data_carta date, registo text not null default '', unique (contrato_id, inicio))`,
  `create table if not exists coeficientes (
    ano int primary key, valor numeric(6,4) not null, aviso text not null default '', data_aviso date,
    dr_numero text not null default '', data_dr date)`,
  `create table if not exists definicoes (chave text primary key, valor text not null)`,
  `create table if not exists tentativas (ip text not null, quando timestamptz not null default now())`,
  `alter table rendas add column if not exists pago_desde date`,
  // "onde" é o nome da fração, e não o id, porque repor uma cópia cria ids novos.
  `create table if not exists despesas (
    id serial primary key, data date not null, descricao text not null, onde text not null,
    valor numeric(10,2) not null check (valor <> 0), anexo text)`,
  // A marca identifica o ficheiro original, para não se anexar duas vezes o mesmo.
  `create table if not exists anexos (marca text primary key, nome text not null, tipo text not null, dados bytea not null)`,
  `create table if not exists impostos (
    id serial primary key, tipo text not null, ano int not null, descricao text not null default '',
    valor numeric(10,2) not null check (valor <> 0), prazo date not null, pago_em date, anexo text)`,
  // Tarefas e queixas. "onde" é o nome da fração, pela mesma razão das despesas.
  `create table if not exists ocorrencias (
    id serial primary key, onde text not null, tipo text not null, texto text not null, data date not null, resolvida_em date)`,
  // Correção de um nome que vinha incompleto do Excel.
  `update unidades set nome = 'Garagem 6' where nome = 'Garagem' and codigo = '5275F'`,
  // Pedido da dona a 22/12/2026: a renda de 2027 da Garagem 6 ficou sem data de carta; leva a da Garagem 2. A marca faz com que só corra uma vez.
  `with g2 as (
      select r.data_carta from rendas r join contratos c on c.id = r.contrato_id join unidades u on u.id = c.unidade_id
      where u.codigo = '5275B' and extract(year from r.inicio) = 2027 and r.data_carta is not null limit 1),
    g6 as (
      select r.id from rendas r join contratos c on c.id = r.contrato_id join unidades u on u.id = c.unidade_id
      where u.codigo = '5275F' and extract(year from r.inicio) = 2027 and r.data_carta is null and r.pago_desde is null),
    marca as (
      insert into definicoes (chave, valor) select 'correcao_garagem6_2027', 'feita' where exists (select 1 from g2) and exists (select 1 from g6)
      on conflict (chave) do nothing returning 1)
    update rendas set data_carta = (select data_carta from g2) where id in (select id from g6) and exists (select 1 from marca)`,
]

async function abrir(): Promise<BD> {
  // O Vercel acrescentou o prefixo TESTDATABASE_ quando a base foi ligada ao projeto.
  const url = process.env.DATABASE_URL || process.env.TESTDATABASE_DATABASE_URL
  let bd: BD
  if (url) {
    const { Pool } = await import('pg')
    const pool = new Pool({ connectionString: url, max: 3 })
    bd = {
      q: async (s, p) => (await pool.query(s, p as any[])).rows,
      tx: async f => {
        const c = await pool.connect()
        try {
          await c.query('begin')
          const r = await f(async (s, p) => (await c.query(s, p as any[])).rows)
          await c.query('commit')
          return r
        } catch (e) {
          await c.query('rollback')
          throw e
        } finally {
          c.release()
        }
      },
    }
  } else {
    if (process.env.VERCEL) throw new Error('Falta a ligação à base de dados (DATABASE_URL) no Vercel')
    const { PGlite } = await import('@electric-sql/pglite')
    const { mkdirSync } = await import('node:fs')
    const pasta = process.env.BD_LOCAL ?? 'dados/bd'
    mkdirSync(pasta, { recursive: true })
    const pg = await PGlite.create(pasta)
    bd = {
      q: async (s, p) => (await pg.query<Linha>(s, p)).rows,
      tx: f => pg.transaction(t => f(async (s, p) => (await t.query<Linha>(s, p)).rows)) as any,
    }
  }
  for (const s of ESQUEMA) await bd.q(s)
  return bd
}

const g = globalThis as unknown as { __bd?: Promise<BD> }
function ligar() {
  g.__bd ??= abrir().catch(e => { g.__bd = undefined; throw e })
  return g.__bd
}
export const q: Consulta = async (s, p) => (await ligar()).q(s, p)
export const tx = async <T,>(f: (q: Consulta) => Promise<T>) => (await ligar()).tx(f)

const num = (v: any) => (v === null ? null : Number(v))

export async function lerUnidades(): Promise<Unidade[]> {
  const [us, cs, rs] = await Promise.all([
    q('select * from unidades order by ordem, id'),
    q(`select id, unidade_id, inquilino, tratamento, saudacao, morada, notas, inicio::text, renegociacao::text, fim::text
       from contratos order by coalesce(fim, '9999-12-31') desc, id desc`),
    q(`select id, contrato_id, inicio::text, valor::text, coeficiente::text, nota, data_carta::text, registo, pago_desde::text from rendas order by inicio`),
  ])
  return us.map(u => ({
    ...u,
    contratos: cs.filter(c => c.unidade_id === u.id).map(c => ({
      ...c,
      rendas: rs.filter(r => r.contrato_id === c.id).map(({ contrato_id, ...r }) => ({ ...r, valor: Number(r.valor), coeficiente: num(r.coeficiente) })),
    })),
  })) as Unidade[]
}

export async function lerCoeficientes(): Promise<Coeficiente[]> {
  const r = await q('select ano, valor::text, aviso, data_aviso::text, dr_numero, data_dr::text from coeficientes order by ano desc')
  return r.map(c => ({ ...c, valor: Number(c.valor) })) as Coeficiente[]
}

export const DEFINICOES_VAZIAS: Definicoes = { senhorio: '', senhorio_morada: '', local: '', predio: '' }

export async function lerDefinicoes(): Promise<Definicoes> {
  const r = await q('select chave, valor from definicoes')
  return { ...DEFINICOES_VAZIAS, ...Object.fromEntries(r.map(x => [x.chave, x.valor])) }
}

export async function lerDespesas(): Promise<Despesa[]> {
  const r = await q(`select d.id, d.data::text, d.descricao, d.onde, d.valor::text, d.anexo, a.nome as ficheiro
    from despesas d left join anexos a on a.marca = d.anexo order by d.data desc, d.id desc`)
  return r.map(d => ({ ...d, valor: Number(d.valor) })) as Despesa[]
}

export async function lerImpostos(): Promise<Imposto[]> {
  const r = await q(`select i.id, i.tipo, i.ano, i.descricao, i.valor::text, i.prazo::text, i.pago_em::text, i.anexo, a.nome as ficheiro
    from impostos i left join anexos a on a.marca = i.anexo order by i.prazo, i.id`)
  return r.map(i => ({ ...i, valor: Number(i.valor) })) as Imposto[]
}

export async function lerOcorrencias(): Promise<Ocorrencia[]> {
  return await q('select id, onde, tipo, texto, data::text, resolvida_em::text from ocorrencias order by data desc, id desc') as Ocorrencia[]
}

/** Os ficheiros anexados não vão na cópia; as despesas, os impostos, as tarefas e as queixas sim. */
export async function exportar() {
  const [unidades, coeficientes, definicoes, despesas, impostos, ocorrencias] = await Promise.all([lerUnidades(), lerCoeficientes(), lerDefinicoes(), lerDespesas(), lerImpostos(), lerOcorrencias()])
  return { versao: 1, unidades, coeficientes, definicoes, despesas, impostos, ocorrencias }
}

/** Substitui tudo pelo conteúdo da cópia. Se algo falhar, fica tudo como estava. */
export async function importar(d: any) {
  if (d?.versao !== 1 || !Array.isArray(d.unidades) || !d.unidades.length || !Array.isArray(d.coeficientes)) {
    throw new Error('Este ficheiro não é uma cópia de segurança deste site.')
  }
  await tx(async q => {
    await q('delete from unidades')
    await q('delete from coeficientes')
    await q('delete from definicoes')
    for (const u of d.unidades) {
      const [{ id: uid }] = await q('insert into unidades (letra, codigo, nome, ordem, notas) values ($1,$2,$3,$4,$5) returning id',
        [u.letra, u.codigo, u.nome, u.ordem, u.notas ?? ''])
      // Do mais antigo para o mais recente, para manter a ordem.
      for (const c of [...u.contratos].reverse()) {
        const [{ id: cid }] = await q(
          `insert into contratos (unidade_id, inquilino, tratamento, saudacao, morada, inicio, renegociacao, fim, notas)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
          [uid, c.inquilino, c.tratamento, c.saudacao, c.morada, c.inicio ?? null, c.renegociacao ?? null, c.fim ?? null, c.notas ?? ''])
        for (const r of c.rendas) {
          await q('insert into rendas (contrato_id, inicio, valor, coeficiente, nota, data_carta, registo, pago_desde) values ($1,$2,$3,$4,$5,$6,$7,$8)',
            [cid, r.inicio, r.valor, r.coeficiente ?? null, r.nota ?? '', r.data_carta ?? null, r.registo ?? '', r.pago_desde ?? null])
        }
      }
    }
    for (const k of d.coeficientes) {
      await q('insert into coeficientes (ano, valor, aviso, data_aviso, dr_numero, data_dr) values ($1,$2,$3,$4,$5,$6)',
        [k.ano, k.valor, k.aviso ?? '', k.data_aviso ?? null, k.dr_numero ?? '', k.data_dr ?? null])
    }
    // As cópias antigas não têm despesas, impostos ou ocorrências: nesse caso ficam as que estão no site. Os anexos nunca são apagados aqui.
    if (Array.isArray(d.despesas)) {
      await q('delete from despesas')
      for (const x of [...d.despesas].reverse()) {
        await q('insert into despesas (data, descricao, onde, valor, anexo) values ($1,$2,$3,$4,$5)', [x.data, x.descricao, x.onde, x.valor, x.anexo ?? null])
      }
    }
    if (Array.isArray(d.impostos)) {
      await q('delete from impostos')
      for (const x of d.impostos) {
        await q('insert into impostos (tipo, ano, descricao, valor, prazo, pago_em, anexo) values ($1,$2,$3,$4,$5,$6,$7)',
          [x.tipo, x.ano, x.descricao ?? '', x.valor, x.prazo, x.pago_em ?? null, x.anexo ?? null])
      }
    }
    if (Array.isArray(d.ocorrencias)) {
      await q('delete from ocorrencias')
      for (const x of [...d.ocorrencias].reverse()) {
        await q('insert into ocorrencias (onde, tipo, texto, data, resolvida_em) values ($1,$2,$3,$4,$5)', [x.onde, x.tipo, x.texto, x.data, x.resolvida_em ?? null])
      }
    }
    for (const chave of Object.keys(DEFINICOES_VAZIAS)) {
      const v = d.definicoes?.[chave]
      if (typeof v === 'string') await q('insert into definicoes (chave, valor) values ($1,$2)', [chave, v])
    }
  })
}
