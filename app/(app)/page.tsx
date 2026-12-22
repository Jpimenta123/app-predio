import Link from 'next/link'
import { lugar } from '@/lib/planta'
import { dataCurta, euros } from '@/lib/rendas'
import { lerResumo, type Linha } from '@/lib/resumo'

function Fracao({ l, tipo }: { l: Linha; tipo: 'casa' | 'loja' | 'garagem' }) {
  return (
    <Link href={`/fracao/${l.u.id}`} className={`fr ${tipo} ${l.c ? '' : 'vaga'}`}>
      {tipo === 'casa' && <span className="janelas" aria-hidden="true"><i /><i className="varanda" /><i /></span>}
      {tipo === 'loja' && <span className="toldo" aria-hidden="true" />}
      <span className="placa">
        <b>{l.u.nome}</b>
        <span className="quem">{l.c ? l.c.inquilino : 'Vaga'}</span>
        {l.atual && <span className="quanto">€ {euros(l.atual.valor)}</span>}
        {l.c?.fim && <span className="et av">Sai a {dataCurta(l.c.fim)}</span>}
        {l.futuro && <span className="et">Entra {l.futuro.inquilino} a {dataCurta(l.futuro.inicio)}</span>}
        {l.urgente && <span className="et av">Enviar carta</span>}
      </span>
    </Link>
  )
}

export default async function Predio() {
  const { linhas, total, vagas } = await lerResumo()
  if (!linhas.length) return (
    <div className="cartao"><h2>Ainda não há dados</h2>
      <p>Vai a <Link href="/definicoes">Definições</Link> e carrega o ficheiro com os dados do prédio.</p></div>
  )
  const com = linhas.map(l => ({ l, onde: lugar(l.u.nome) }))
  const andares = new Map<number, { l: Linha; lado: number }[]>()
  for (const { l, onde } of com) if (onde.zona === 'andar') andares.set(onde.andar, [...(andares.get(onde.andar) ?? []), { l, lado: onde.lado }])
  const rc = com.filter(x => x.onde.zona === 'rc'), garagens = com.filter(x => x.onde.zona === 'garagem')
  const urgentes = linhas.filter(l => l.urgente)

  return (
    <>
      <div className="cab"><h1>O prédio</h1>
        <span className="suave">€ {euros(total)} por mês · {vagas === 1 ? '1 fração vaga' : `${vagas} frações vagas`}</span></div>
      {urgentes.length > 0 && (
        <div className="caixa"><b>Cartas a enviar em breve:</b>{' '}
          {urgentes.map(l => `${l.u.nome} (recebida até ${dataCurta(l.prox!.limite)})`).join(', ')}.{' '}
          <Link href={`/aumentos?ano=${urgentes[0].prox!.inicio.slice(0, 4)}`}>Tratar das cartas</Link></div>
      )}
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
    </>
  )
}
