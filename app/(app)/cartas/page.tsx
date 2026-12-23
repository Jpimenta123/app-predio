import Link from 'next/link'
import { Imprimir } from '@/app/formulario'
import { cartasPedidas } from '@/lib/lote'

export default async function Cartas({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const p = new URLSearchParams(Object.entries(await searchParams).flatMap(([k, v]) => [v].flat().map(x => [k, x ?? ''])))
  const cartas = await cartasPedidas(p)
  const de = Number(p.get('de'))
  return (
    <>
      <div className="so-ecra">
        <p>{de > 0 ? <Link href={`/fracao/${de}/aumento`}>← Voltar ao aumento</Link> : <Link href={`/aumentos?ano=${Number(p.get('ano')) || ''}`}>← Coeficiente e cartas</Link>}</p>
        <div className="cab"><h1>{cartas.length === 1 ? '1 carta' : `${cartas.length} cartas`}</h1>
          {cartas.length > 0 && <div className="acoes"><a className="botao" href={`/api/carta?${p}`}>Descarregar em Word</a><Imprimir /></div>}</div>
        {!cartas.length && <div className="caixa">Não escolheste nenhuma fração.</div>}
      </div>
      {cartas.map(({ nome, carta: c }) => (
        <article className="folha" key={nome}>
          <div className="bl">{c.remetente.map((l, i) => <p key={i}>{l}</p>)}</div>
          <div className="bl dest">{c.destinatario.map((l, i) => <p key={i}>{l}</p>)}</div>
          <p><b>{c.assunto}</b></p><p><b>{c.registo}</b></p><p>{c.saudacao}</p>
          {c.corpo.map((tr, i) => <p key={i}>{tr.map((x, j) => x.n ? <b key={j}>{x.t}</b> : <span key={j}>{x.t}</span>)}</p>)}
          <p>{c.despedida}</p><p>{c.localData}</p><p>{c.assinatura}</p><hr />
        </article>
      ))}
    </>
  )
}
