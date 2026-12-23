import Link from 'next/link'
import { Lista } from './lista'
import { Troca } from './troca'
import { lerImpostos } from '@/lib/bd'
import { situacaoImposto, type Imposto } from '@/lib/impostos'
import { lugar } from '@/lib/planta'
import { dataCurta, euros } from '@/lib/rendas'
import { lerResumo, type Linha } from '@/lib/resumo'

function Fracao({ l, tipo }: { l: Linha; tipo: 'casa' | 'loja' | 'garagem' }) {
  return (
    <Link href={`/fracao/${l.u.id}`} className={`fr ${tipo} ${l.c ? '' : 'vaga'} ${l.emOrdem ? 'verde' : l.sit.cor}`}>
      {tipo === 'casa' && <span className="janelas" aria-hidden="true"><i /><i className="varanda" /><i /></span>}
      {tipo === 'loja' && <span className="montra" aria-hidden="true" />}
      {tipo === 'garagem' && <span className="portao" aria-hidden="true" />}
      <span className="placa">
        <span className="linha"><b>{l.u.nome}</b>{l.atual && <span className="quanto">€ {euros(l.atual.valor)}</span>}</span>
        <span className="quem">{l.c ? l.c.inquilino : 'Vaga'}</span>
        {l.c?.fim && <span className="et av">Sai a {dataCurta(l.c.fim)}</span>}
        {l.futuro && <span className="et">Entra {l.futuro.inquilino} a {dataCurta(l.futuro.inicio)}</span>}
        {l.emOrdem && <span className="et ok">Tudo em ordem</span>}
        {l.sit.cor && <span className={`et ${l.sit.cor === 'vermelho' ? 'er' : 'av'}`}>{l.sit.texto}</span>}
      </span>
    </Link>
  )
}

/** O que há para fazer, com o mais urgente primeiro. Cada aviso abre a linha onde se resolve. */
function avisos(linhas: Linha[], impostos: Imposto[], dia: string) {
  const emAumentos = (l: Linha) => `/aumentos?ano=${l.prox!.inicio.slice(0, 4)}&f=${l.u.id}#f${l.u.id}`
  const passou = (cor: string, texto: string) => (cor === 'vermelho' ? `${texto} ` : '')
  return [
    ...linhas.filter(l => l.confirmar).map(l => ({ chave: `f${l.u.id}`, cor: l.sit.cor, nome: l.u.nome, para: emAumentos(l),
      texto: `${passou(l.sit.cor, 'Pagamento em atraso.')}Já paga a nova renda de € ${euros(l.prox!.valor)}?` })),
    ...linhas.filter(l => l.urgente).map(l => ({ chave: `f${l.u.id}`, cor: l.sit.cor, nome: l.u.nome, para: emAumentos(l),
      texto: `${passou(l.sit.cor, 'O prazo habitual passou.')}Carta tem de chegar até ${dataCurta(l.prox!.limite)}` })),
    ...impostos.map(i => ({ i, cor: situacaoImposto(i, dia).cor })).filter(x => x.cor === 'amarelo' || x.cor === 'vermelho').map(({ i, cor }) => ({
      chave: `i${i.id}`, cor, nome: i.tipo === 'Outro' && i.descricao ? i.descricao : `${i.tipo} de ${i.ano}`, para: `/impostos?ano=${i.prazo.slice(0, 4)}&i=${i.id}#i${i.id}`,
      texto: `${passou(cor, 'O prazo passou.')}€ ${euros(i.valor)} até ${dataCurta(i.prazo)}` })),
  ].sort((a, b) => Number(b.cor === 'vermelho') - Number(a.cor === 'vermelho'))
}

function Desenho({ linhas }: { linhas: Linha[] }) {
  const com = linhas.map(l => ({ l, onde: lugar(l.u.nome) }))
  const andares = new Map<number, { l: Linha; lado: number }[]>()
  for (const { l, onde } of com) if (onde.zona === 'andar') andares.set(onde.andar, [...(andares.get(onde.andar) ?? []), { l, lado: onde.lado }])
  const rc = com.filter(x => x.onde.zona === 'rc')
  const garagens = com.filter(x => x.onde.zona === 'garagem').sort((a, b) => a.l.u.nome.localeCompare(b.l.u.nome, 'pt', { numeric: true }))
  return (
    <div className="predio">
      <div className="telhado" aria-hidden="true" />
      {[...andares].sort((a, b) => b[0] - a[0]).map(([n, fs]) => (
        <section className="piso" key={n} aria-label={`${n}º andar`}>
          <span className="num" aria-hidden="true">{n}º</span>
          {fs.sort((a, b) => a.lado - b.lado).map(({ l }) => <Fracao key={l.u.id} l={l} tipo="casa" />)}
        </section>
      ))}
      {rc.length > 0 && <section className="piso rc" aria-label="Rés do chão">
        <span className="num" aria-hidden="true">R/C</span>{rc.map(({ l }) => <Fracao key={l.u.id} l={l} tipo="loja" />)}</section>}
      {garagens.length > 0 && <section className="piso gar" aria-label="Garagens">
        <span className="num" aria-hidden="true">Gar.</span><div>{garagens.map(({ l }) => <Fracao key={l.u.id} l={l} tipo="garagem" />)}</div></section>}
    </div>
  )
}

export default async function Predio({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const [{ ver }, { dia, linhas, total, futuro, vagas }, impostos] = await Promise.all([searchParams, lerResumo(), lerImpostos()])
  if (!linhas.length) return (
    <div className="cartao"><h2>Ainda não há dados</h2>
      <p>Vai a <Link href="/definicoes">Definições</Link> e carrega o ficheiro com os dados do prédio.</p></div>
  )
  const tratar = avisos(linhas, impostos, dia), lista = ver === 'lista'

  return (
    <>
      <h1 className="so-leitor">O prédio</h1>
      <section className="tratar"><h2>A tratar</h2>
        {tratar.length ? <ul>{tratar.map(t => (
          <li key={t.chave} className={t.cor}><Link href={t.para}><b>{t.nome}</b><span>{t.texto}</span></Link></li>))}</ul>
          : <p><span className="et ok">Tudo em ordem</span> <span className="suave">Não há cartas, pagamentos nem impostos para tratar agora.</span></p>}
      </section>
      <div className="barra">
        <div className="totais">
          <div><span className="suave">Rendas por mês</span><strong>€ {euros(total)}</strong></div>
          {futuro !== total && <div><span className="suave">Depois dos próximos aumentos</span><strong>€ {euros(futuro)}</strong></div>}
          <div><span className="suave">Frações vagas</span><strong>{vagas} de {linhas.length}</strong></div>
        </div>
        <Troca nome="Ver as frações em" vistas={[{ nome: 'Desenho', para: '/', ativa: !lista }, { nome: 'Lista', para: '/?ver=lista', ativa: lista }]} />
      </div>
      {lista ? <Lista linhas={linhas} /> : <Desenho linhas={linhas} />}
    </>
  )
}
