'use server'
import { createHash } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { DEFINICOES_VAZIAS, importar, lerCoeficientes, lerUnidades, q, tx, type Consulta } from '@/lib/bd'
import { procurarCoeficiente } from '@/lib/coeficiente'
import { lerValor, MAX_ANEXO, tipoReal } from '@/lib/despesas'
import { TIPOS_OCORRENCIA } from '@/lib/historico'
import { TIPOS_IMPOSTO } from '@/lib/impostos'
import { exigirSessao } from '@/lib/entrada'
import { aumentoDoAno, contratoAtivo, dataValida, hoje, lerNumero } from '@/lib/rendas'
import { COOKIE, criarSessao, DURACAO, palavraCerta } from '@/lib/sessao'
import type { Estado } from './formulario'

class Invalido extends Error {}
const txt = (f: FormData, k: string) => String(f.get(k) ?? '').replace(/\r\n/g, '\n').trim()
const obrig = (f: FormData, k: string, nome: string) => {
  const v = txt(f, k)
  if (!v) throw new Invalido(`Falta preencher: ${nome}.`)
  return v
}
const data = (f: FormData, k: string, nome: string) => {
  const v = txt(f, k)
  if (v && !dataValida(v)) throw new Invalido(`Data inválida: ${nome}.`)
  return v || null
}
const dataObrig = (f: FormData, k: string, nome: string) => { obrig(f, k, nome); return data(f, k, nome)! }
const id = (f: FormData, k = 'id') => {
  const n = Number(f.get(k))
  if (!Number.isInteger(n) || n <= 0) throw new Invalido('Pedido inválido.')
  return n
}
/** Lê os campos "mes" e "ano"; sem mês escolhido devolve null. */
const mes = (f: FormData) => {
  if (!txt(f, 'mes')) return null
  const d = `${txt(f, 'ano')}-${txt(f, 'mes').padStart(2, '0')}-01`
  if (!dataValida(d)) throw new Invalido('Mês inválido.')
  if (d > hoje()) throw new Invalido('Esse mês ainda não chegou.')
  return d
}
const valor = (f: FormData, k: string) => {
  const n = lerNumero(txt(f, k))
  if (!(n > 0) || n > 99999) throw new Invalido('O valor da renda não é válido.')
  return n.toFixed(2)
}
const coef = (f: FormData, k: string) => {
  const n = lerNumero(txt(f, k))
  if (!(n > 0.9 && n < 1.2)) throw new Invalido('O coeficiente deve ser parecido com 1,0256.')
  return n.toFixed(4)
}

async function fazer(f: () => Promise<string>): Promise<Estado> {
  await exigirSessao()
  try {
    const ok = await f()
    revalidatePath('/', 'layout')
    return { ok }
  } catch (e: any) {
    if (e instanceof Invalido) return { erro: e.message }
    if (e?.code === '23505') return { erro: 'Já existe uma renda com essa data de início.' }
    console.error(e)
    return { erro: 'Não foi possível guardar. Tenta outra vez.' }
  }
}

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  await q(`delete from tentativas where quando < now() - interval '15 minutes'`)
  const [{ n }] = await q('select count(*)::int as n from tentativas where ip = $1', [ip])
  if (n >= 10) return { erro: 'Demasiadas tentativas. Espera 15 minutos.' }
  if (!palavraCerta(String(f.get('palavra') ?? ''))) {
    await q('insert into tentativas (ip) values ($1)', [ip])
    return { erro: 'Palavra-passe errada.' }
  }
  ;(await cookies()).set(COOKIE, criarSessao(), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && !!process.env.VERCEL, maxAge: DURACAO, path: '/',
  })
  redirect('/')
}
export async function sair() {
  ;(await cookies()).delete(COOKIE)
  redirect('/login')
}

/** Guarda a fração e, se houver, o inquilino atual. */
export async function guardarFracao(_: Estado, f: FormData): Promise<Estado> {
  const r = await fazer(async () => {
    const uid = id(f), cid = f.has('contrato_id') ? id(f, 'contrato_id') : null
    const unidade = [uid, obrig(f, 'nome', 'nome da fração'), txt(f, 'letra').toUpperCase(), txt(f, 'codigo'), txt(f, 'notas_unidade')]
    const inicio = data(f, 'inicio', 'início'), fim = data(f, 'fim', 'fim')
    if (inicio && fim && fim < inicio) throw new Invalido('O fim do contrato é anterior ao início.')
    const contrato = cid && [cid, uid, obrig(f, 'inquilino', 'inquilino'), txt(f, 'tratamento'), txt(f, 'saudacao'), txt(f, 'morada'), inicio, data(f, 'renegociacao', 'renegociação'), fim, txt(f, 'notas')]
    if (cid) {
      const [outro] = await q(`select inquilino from contratos where unidade_id=$1 and id<>$2
        and coalesce(inicio, '0001-01-01') <= coalesce($4::date, '9999-12-31') and coalesce(fim, '9999-12-31') >= coalesce($3::date, '0001-01-01')`, [uid, cid, inicio, fim])
      if (outro) throw new Invalido(`Estas datas sobrepõem-se ao contrato de ${outro.inquilino}.`)
    }
    await tx(async q => {
      await q('update despesas set onde=$2 where onde=(select nome from unidades where id=$1)', [uid, unidade[1]])
      await q('update ocorrencias set onde=$2 where onde=(select nome from unidades where id=$1)', [uid, unidade[1]])
      await q('update unidades set nome=$2, letra=$3, codigo=$4, notas=$5 where id=$1', unidade)
      if (contrato) await q('update contratos set inquilino=$3, tratamento=$4, saudacao=$5, morada=$6, inicio=$7, renegociacao=$8, fim=$9, notas=$10 where id=$1 and unidade_id=$2', contrato)
    })
    return 'ok'
  })
  if (r?.ok) redirect(`/fracao/${Number(f.get('id'))}?guardado=1`)
  return r
}

export async function novoContrato(_: Estado, f: FormData) {
  return fazer(async () => {
    const uid = id(f, 'unidade_id'), inicio = dataObrig(f, 'inicio', 'início do contrato'), v = valor(f, 'valor')
    const inquilino = obrig(f, 'inquilino', 'inquilino')
    const [outro] = await q('select 1 from contratos where unidade_id=$1 and (fim is null or fim >= $2)', [uid, inicio])
    if (outro) throw new Invalido('Já há um contrato em vigor nessa data. Preenche primeiro o fim desse contrato.')
    await q(`with c as (insert into contratos (unidade_id, inquilino, tratamento, saudacao, morada, inicio) values ($1,$2,$3,$4,$5,$6) returning id)
             insert into rendas (contrato_id, inicio, valor, nota) select id, $6, $7, 'Renda inicial' from c`,
      [uid, inquilino, txt(f, 'tratamento'), txt(f, 'saudacao'), txt(f, 'morada'), inicio, v])
    return 'Novo inquilino registado.'
  })
}

export async function novaRenda(_: Estado, f: FormData) {
  return fazer(async () => {
    const c = txt(f, 'coeficiente')
    await q('insert into rendas (contrato_id, inicio, valor, coeficiente, nota) values ($1,$2,$3,$4,$5)',
      [id(f, 'contrato_id'), dataObrig(f, 'inicio', 'data de início'), valor(f, 'valor'), c ? coef(f, 'coeficiente') : null, txt(f, 'nota')])
    return 'Renda acrescentada.'
  })
}
export async function guardarRenda(_: Estado, f: FormData): Promise<Estado> {
  const r = await fazer(async () => {
    const c = txt(f, 'coeficiente')
    await q('update rendas set inicio=$2, valor=$3, coeficiente=$4, nota=$5, data_carta=$6, registo=$7, pago_desde=$8 where id=$1',
      [id(f), dataObrig(f, 'inicio', 'data de início'), valor(f, 'valor'), c ? coef(f, 'coeficiente') : null, txt(f, 'nota'), data(f, 'data_carta', 'data da carta'), txt(f, 'registo'), mes(f)])
    return 'ok'
  })
  if (r?.ok) redirect(`/fracao/${Number(f.get('unidade_id'))}?guardado=1`)
  return r
}
/** Textos que se editam na própria página. Os nomes das colunas vêm só desta lista. */
const TEXTOS: Record<string, string> = {
  morada: 'update contratos set morada=$2 where id=$1 returning id',
  observacoes: 'update contratos set notas=$2 where id=$1 returning id',
  nota: 'update rendas set nota=$2 where id=$1 returning id',
  fracao: 'update unidades set notas=$2 where id=$1 returning id',
}
export async function guardarTexto(_: Estado, f: FormData) {
  return fazer(async () => {
    const campo = txt(f, 'campo')
    if (!Object.hasOwn(TEXTOS, campo)) throw new Invalido('Pedido inválido.')
    const [r] = await q(TEXTOS[campo], [id(f), txt(f, 'texto')])
    if (!r) throw new Invalido('Já não existe. Atualiza a página.')
    return 'Guardado.'
  })
}
export async function comecouAPagar(_: Estado, f: FormData) {
  return fazer(async () => {
    const m = mes(f)
    if (!m) throw new Invalido('Escolhe o mês.')
    const [r] = await q('select data_carta::text from rendas where id=$1', [id(f)])
    if (r?.data_carta && m.slice(0, 7) < r.data_carta.slice(0, 7)) throw new Invalido('Esse mês é anterior à carta.')
    await q('update rendas set pago_desde=$2 where id=$1', [id(f), m])
    return 'Registado.'
  })
}
/** Só para quem ainda não entrou; os outros contratos ficam sempre no histórico. */
export async function cancelarEntrada(_: Estado, f: FormData) {
  return fazer(async () => { await q('delete from contratos where id=$1 and inicio > $2', [id(f), hoje()]); return 'Entrada cancelada.' })
}
export async function apagarRenda(_: Estado, f: FormData) {
  return fazer(async () => { await q('delete from rendas where id=$1', [id(f)]); return 'Apagada.' })
}

/** Anula de uma vez as cartas de um ano marcadas com a mesma data. Não toca nas que já estão a ser pagas nem nas que têm rendas posteriores. */
export async function anularEnvios(_: Estado, f: FormData) {
  return fazer(async () => {
    const r = await q(`delete from rendas r where data_carta=$1 and pago_desde is null and extract(year from inicio)=$2
      and not exists (select 1 from rendas x where x.contrato_id=r.contrato_id and x.inicio>r.inicio) returning id`,
      [dataObrig(f, 'data_carta', 'data da carta'), id(f, 'ano')])
    return r.length === 1 ? '1 carta anulada.' : `${r.length} cartas anuladas.`
  })
}

export async function guardarCoeficiente(_: Estado, f: FormData) {
  return fazer(async () => {
    const ano = id(f, 'ano')
    if (ano < 2000 || ano > 2100) throw new Invalido('Ano inválido.')
    await q(`insert into coeficientes (ano, valor, aviso, data_aviso, dr_numero, data_dr) values ($1,$2,$3,$4,$5,$6)
             on conflict (ano) do update set valor=excluded.valor, aviso=excluded.aviso, data_aviso=excluded.data_aviso, dr_numero=excluded.dr_numero, data_dr=excluded.data_dr`,
      [ano, coef(f, 'valor'), txt(f, 'aviso'), data(f, 'data_aviso', 'data do aviso'), txt(f, 'dr_numero'), data(f, 'data_dr', 'data do Diário da República')])
    return `Coeficiente de ${ano} guardado.`
  })
}

export async function procurar(ano: number) {
  await exigirSessao()
  if (!Number.isInteger(ano) || ano < 2020 || ano > 2100) return []
  return procurarCoeficiente(ano)
}

/** Regista cartas como enviadas; a renda nova só conta quando se confirmar que já é paga. Ou ficam todas registadas, ou nenhuma. */
async function registarCartas(cids: number[], ano: number, dc: string, registo = '') {
  const [us, ks] = await Promise.all([lerUnidades(), lerCoeficientes()])
  const novas = cids.map(cid => {
    const u = us.find(u => contratoAtivo(u, hoje())?.id === cid)
    if (!u) throw new Invalido('Contrato não encontrado.')
    const a = aumentoDoAno(contratoAtivo(u, hoje())!, ano, y => ks.find(k => k.ano === y)?.valor ?? null, dc)
    if (a.tipo === 'nao') throw new Invalido(`${u.nome}: ${a.motivo}.`)
    if (a.tipo === 'enviado') throw new Invalido(`${u.nome}: este aumento já está registado.`)
    return [cid, a.inicio, a.valor.toFixed(2), a.coeficiente.toFixed(4), dc, registo]
  })
  await tx(async q => {
    for (const n of novas) await q('insert into rendas (contrato_id, inicio, valor, coeficiente, data_carta, registo) values ($1,$2,$3,$4,$5,$6)', n)
  })
}
export async function marcarEnviada(_: Estado, f: FormData) {
  return fazer(async () => {
    await registarCartas([id(f, 'contrato_id')], id(f, 'ano'), dataObrig(f, 'data_carta', 'data da carta'), txt(f, 'registo'))
    return 'Registada.'
  })
}
export async function marcarVarias(_: Estado, f: FormData) {
  return fazer(async () => {
    const cids = [...new Set(f.getAll('c').map(Number))]
    if (!cids.length) throw new Invalido('Escolhe pelo menos uma fração.')
    await registarCartas(cids, id(f, 'ano'), dataObrig(f, 'data', 'data das cartas'))
    return cids.length === 1 ? '1 carta marcada como enviada.' : `${cids.length} cartas marcadas como enviadas.`
  })
}

/** Tarefas e queixas de uma fração. */
export async function guardarOcorrencia(_: Estado, f: FormData) {
  return fazer(async () => {
    const tipo = txt(f, 'tipo'), d = dataObrig(f, 'data', 'data')
    if (!TIPOS_OCORRENCIA.includes(tipo)) throw new Invalido('Escolhe se é uma tarefa ou uma queixa.')
    if (f.has('feita') && d > hoje()) throw new Invalido('Essa data ainda não chegou.')
    const [r] = await q(`insert into ocorrencias (onde, tipo, texto, data, resolvida_em) select nome, $2, $3, $4, $5 from unidades where id=$1 returning id`,
      [id(f, 'unidade_id'), tipo, obrig(f, 'texto', 'descrição').slice(0, 1000), d, f.has('feita') ? d : null])
    if (!r) throw new Invalido('Fração não encontrada.')
    return 'Guardada.'
  })
}
export async function resolverOcorrencia(_: Estado, f: FormData) {
  const r = await fazer(async () => {
    await q('update ocorrencias set resolvida_em=$2 where id=$1', [id(f), f.has('reabrir') ? null : hoje()])
    return f.has('reabrir') ? 'Reaberta.' : 'Resolvida.'
  })
  if (r?.ok && f.has('voltar') && !f.has('reabrir')) redirect(`/fracao/${id(f, 'voltar')}`)
  return r
}
export async function apagarOcorrencia(_: Estado, f: FormData) {
  const r = await fazer(async () => { await q('delete from ocorrencias where id=$1', [id(f)]); return 'Apagada.' })
  if (r?.ok && f.has('voltar')) redirect(`/fracao/${id(f, 'voltar')}`)
  return r
}

/** Lê e confirma os campos de uma despesa, e o ficheiro, se houver. */
async function camposDespesa(f: FormData) {
  const valor = lerValor(txt(f, 'valor'))
  if (!valor || Math.abs(valor) > 9999999) throw new Invalido('O valor não é válido.')
  const campos = [dataObrig(f, 'data', 'data'), obrig(f, 'descricao', 'descrição').slice(0, 200), obrig(f, 'onde', 'andar').slice(0, 100), valor.toFixed(2)]
  return { campos, anexo: await lerAnexo(f) }
}
async function lerAnexo(f: FormData) {
  const fich = f.get('anexo')
  if (!(fich instanceof File) || !fich.size) return null
  if (fich.size > MAX_ANEXO) throw new Invalido('O anexo tem mais de 4 MB.')
  const dados = Buffer.from(await fich.arrayBuffer()), tipo = tipoReal(dados)
  if (!tipo) throw new Invalido('O anexo tem de ser PDF, JPG ou PNG.')
  // As fotografias chegam reduzidas; a marca que vem do browser é a do ficheiro original.
  const m = txt(f, 'marca'), marca = /^[0-9a-f]{64}$/.test(m) ? m : createHash('sha256').update(dados).digest('hex')
  return { marca, nome: fich.name.slice(0, 200), tipo, dados }
}
type AnexoNovo = Awaited<ReturnType<typeof lerAnexo>>
const guardarAnexo = async (q: Consulta, a: AnexoNovo) => {
  if (a) await q('insert into anexos (marca, nome, tipo, dados) values ($1,$2,$3,$4) on conflict (marca) do nothing', [a.marca, a.nome, a.tipo, a.dados])
}
const limparAnexo = (q: Consulta, marca?: string | null) =>
  q('delete from anexos where marca=$1 and not exists (select 1 from despesas where anexo=$1) and not exists (select 1 from impostos where anexo=$1)', [marca ?? ''])

export async function guardarDespesa(_: Estado, f: FormData) {
  return fazer(async () => {
    const { campos, anexo } = await camposDespesa(f)
    await tx(async q => {
      await guardarAnexo(q, anexo)
      await q('insert into despesas (data, descricao, onde, valor, anexo) values ($1,$2,$3,$4,$5)', [...campos, anexo?.marca ?? null])
    })
    return 'Guardada.'
  })
}
export async function editarDespesa(_: Estado, f: FormData): Promise<Estado> {
  const r = await fazer(async () => {
    const did = id(f), { campos, anexo } = await camposDespesa(f)
    await tx(async q => {
      const [antes] = await q('select anexo from despesas where id=$1', [did])
      if (!antes) throw new Invalido('Esta despesa já não existe.')
      await guardarAnexo(q, anexo)
      await q('update despesas set data=$2, descricao=$3, onde=$4, valor=$5, anexo=coalesce($6, anexo) where id=$1', [did, ...campos, anexo?.marca ?? null])
      if (anexo) await limparAnexo(q, antes.anexo)
    })
    return 'ok'
  })
  if (r?.ok) redirect(`/despesas?ano=${txt(f, 'data').slice(0, 4)}`)
  return r
}
export async function apagarDespesa(_: Estado, f: FormData) {
  return fazer(async () => {
    await tx(async q => {
      const [d] = await q('delete from despesas where id=$1 returning anexo', [id(f)])
      await limparAnexo(q, d?.anexo)
    })
    return 'Apagada.'
  })
}

const camposImposto = (f: FormData) => {
  const tipo = txt(f, 'tipo'), ano = Number(txt(f, 'ano')), pago = data(f, 'pago_em', 'data de pagamento')
  if (!TIPOS_IMPOSTO.includes(tipo)) throw new Invalido('Escolhe o imposto.')
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new Invalido('O ano não é válido.')
  if (pago && pago > hoje()) throw new Invalido('A data de pagamento ainda não chegou.')
  return { tipo, ano, pago, descricao: txt(f, 'descricao').slice(0, 200) }
}
const valorImposto = (s: unknown) => {
  const v = lerValor(String(s ?? ''))
  if (!v || Math.abs(v) > 9999999) throw new Invalido('O valor não é válido.')
  return v.toFixed(2)
}
/** Guarda um imposto, com uma linha por prestação. */
export async function guardarImposto(_: Estado, f: FormData) {
  return fazer(async () => {
    const c = camposImposto(f), anexo = await lerAnexo(f), prazos = f.getAll('prazo').map(String)
    const linhas = f.getAll('valor').map((v, i) => ({ valor: valorImposto(v), prazo: prazos[i] ?? '' }))
    if (!linhas.length || linhas.length > 3) throw new Invalido('Pedido inválido.')
    if (linhas.some(l => !dataValida(l.prazo))) throw new Invalido('Falta a data de pagamento.')
    await tx(async q => {
      await guardarAnexo(q, anexo)
      for (const [i, l] of linhas.entries()) {
        const parte = linhas.length > 1 ? `${i + 1}.ª prestação${c.descricao && `, ${c.descricao}`}` : c.descricao
        await q('insert into impostos (tipo, ano, descricao, valor, prazo, pago_em, anexo) values ($1,$2,$3,$4,$5,$6,$7)', [c.tipo, c.ano, parte, l.valor, l.prazo, c.pago, anexo?.marca ?? null])
      }
    })
    return linhas.length > 1 ? `${linhas.length} prestações guardadas.` : 'Imposto guardado.'
  })
}
export async function editarImposto(_: Estado, f: FormData): Promise<Estado> {
  const r = await fazer(async () => {
    const iid = id(f), c = camposImposto(f), v = valorImposto(f.get('valor')), prazo = dataObrig(f, 'prazo', 'data de pagamento'), anexo = await lerAnexo(f)
    await tx(async q => {
      const [antes] = await q('select anexo from impostos where id=$1', [iid])
      if (!antes) throw new Invalido('Este imposto já não existe.')
      await guardarAnexo(q, anexo)
      await q('update impostos set tipo=$2, ano=$3, descricao=$4, valor=$5, prazo=$6, pago_em=$7, anexo=coalesce($8, anexo) where id=$1', [iid, c.tipo, c.ano, c.descricao, v, prazo, c.pago, anexo?.marca ?? null])
      if (anexo) await limparAnexo(q, antes.anexo)
    })
    return 'ok'
  })
  if (r?.ok) redirect(`/impostos?ano=${txt(f, 'prazo').slice(0, 4)}`)
  return r
}
export async function pagarImposto(_: Estado, f: FormData) {
  return fazer(async () => {
    const d = dataObrig(f, 'pago_em', 'data de pagamento')
    if (d > hoje()) throw new Invalido('Essa data ainda não chegou.')
    await q('update impostos set pago_em=$2 where id=$1', [id(f), d])
    return 'Registado.'
  })
}
export async function apagarImposto(_: Estado, f: FormData) {
  return fazer(async () => {
    await tx(async q => {
      const [i] = await q('delete from impostos where id=$1 returning anexo', [id(f)])
      await limparAnexo(q, i?.anexo)
    })
    return 'Apagado.'
  })
}

export async function guardarDefinicoes(_: Estado, f: FormData) {
  return fazer(async () => {
    for (const k of Object.keys(DEFINICOES_VAZIAS)) {
      await q('insert into definicoes (chave, valor) values ($1,$2) on conflict (chave) do update set valor=excluded.valor', [k, txt(f, k)])
    }
    return 'Definições guardadas.'
  })
}

export async function reporCopia(_: Estado, f: FormData) {
  return fazer(async () => {
    const fich = f.get('ficheiro')
    if (!(fich instanceof File) || !fich.size) throw new Invalido('Escolhe um ficheiro.')
    try {
      await importar(JSON.parse(await fich.text()))
    } catch (e) {
      console.error(e)
      throw new Invalido('O ficheiro não é uma cópia válida. Os dados ficaram como estavam.')
    }
    return 'Dados carregados.'
  })
}
