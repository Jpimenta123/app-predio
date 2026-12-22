import Link from 'next/link'
import { ComecouAPagar } from './pagamento'
import { lerImpostos } from '@/lib/bd'
import { situacaoImposto } from '@/lib/impostos'
import { lugar } from '@/lib/planta'
import { dataCurta, euros } from '@/lib/rendas'
import { lerResumo, type Linha } from '@/lib/resumo'

function Fracao({ l, tipo }: { l: Linha; tipo: 'casa' | 'loja' | 'garagem' }) {
  return (
    <Link href={`/fracao/${l.u.id}`} className={`fr ${tipo} ${l.c ? '' : 'vaga'} ${l.sit.cor}`}>
      {tipo === 'casa' && <span className="janelas" aria-hidden="true"><i /><i className="varanda" /><i /></span>}
      {tipo === 'loja' && <span className="montra" aria-hidden="true" />}
      {tipo === 'garagem' && <span className="portao" aria-hidden="true" />}
      <span className="placa">
        <span className="linha"><b>{l.u.nome}</b>{l.atual && <span className="quanto">€ {euros(l.atual.valor)}</span>}</span>
        <span className="quem">{l.c ? l.c.inquilino : 'Vaga'}</span>
        {l.c?.fim && <span className="et av">Sai a {dataCurta(l.c.fim)}</span>}
        {l.futuro && <span className="et">Entra {l.futuro.inquilino} a {dataCurta(l.futuro.inicio)}</span>}
        {l.sit.cor && <span className={`et ${l.sit.cor === 'vermelho' ? 'er' : 'av'}`}>{l.sit.texto}</span>}
      </span>
    </Link>
  )
}

export default async function Predio() {
  const [{ dia, linhas, total, futuro, vagas }, impostos] = await Promise.all([lerResumo(), lerImpostos()])
  if (!linhas.length) return (
    <div className="cartao"><h2>Ainda não há dados</h2>
      <p>Vai a <Link href="/definicoes">Definições</Link> e carrega o ficheiro com os dados do prédio.</p></div>
  )
  const com = linhas.map(l => ({ l, onde: lugar(l.u.nome) }))
  const andares = new Map<number, { l: Linha; lado: number }[]>()
  for (const { l, onde } of com) if (onde.zona === 'andar') andares.set(onde.andar, [...(andares.get(onde.andar) ?? []), { l, lado: onde.lado }])
  const rc = com.filter(x => x.onde.zona === 'rc')
  const garagens = com.filter(x => x.onde.zona === 'garagem').sort((a, b) => a.l.u.nome.localeCompare(b.l.u.nome, 'pt', { numeric: true }))
  const urgentes = linhas.filter(l => l.urgente), confirmar = linhas.filter(l => l.confirmar)
  const aPagar = impostos.map(i => ({ i, sit: situacaoImposto(i, dia) })).filter(x => x.sit.cor === 'amarelo' || x.sit.cor === 'vermelho')

  return (
    <>
      <h1 className="so-leitor">O prédio</h1>
      <div className="inicio">
        <aside>
          <div className="total"><span>Rendas por mês</span><strong>€ {euros(total)}</strong>
            {futuro > total && <span>€ {euros(futuro)} depois dos próximos aumentos</span>}
            <span>{vagas === 0 ? 'Sem frações vagas' : vagas === 1 ? '1 fração vaga' : `${vagas} frações vagas`}</span></div>
          <div className="tratar"><h2>A tratar</h2>
            {confirmar.length > 0 && <ul>{confirmar.map(l => (
              <li key={l.u.id} className={l.sit.cor}><b>{l.u.nome}</b><span>{l.sit.cor === 'vermelho' && 'Pagamento em atraso. '}Já paga a nova renda de € {euros(l.prox!.valor)}?</span><ComecouAPagar r={l.prox!.renda!} /></li>
            ))}</ul>}
            {aPagar.length > 0 && <ul>{aPagar.map(({ i, sit }) => (
              <li key={i.id} className={sit.cor}><b>{i.tipo === 'Outro' && i.descricao ? i.descricao : `${i.tipo} de ${i.ano}`}</b><span>{sit.cor === 'vermelho' && 'O prazo passou. '}€ {euros(i.valor)} até {dataCurta(i.prazo)}. <Link href={`/impostos?ano=${i.prazo.slice(0, 4)}`}>Ver</Link></span></li>
            ))}</ul>}
            {urgentes.length ? <>
              <ul>{urgentes.map(l => (
                <li key={l.u.id} className={l.sit.cor}><b>{l.u.nome}</b><span>{l.sit.cor === 'vermelho' && 'O prazo habitual passou. '}Carta tem de chegar até {dataCurta(l.prox!.limite)}</span></li>
              ))}</ul>
              <Link className="botao" href={`/aumentos?ano=${urgentes[0].prox!.inicio.slice(0, 4)}`}>Tratar das cartas</Link>
            </> : confirmar.length === 0 && aPagar.length === 0 && <p className="suave">Nenhuma carta para enviar nos próximos 45 dias.</p>}
          </div>
        </aside>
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
      </div>
    </>
  )
}
