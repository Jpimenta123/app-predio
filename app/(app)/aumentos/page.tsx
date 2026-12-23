import Link from 'next/link'
import { lerAumentos } from '@/lib/lote'
import { anoDosAumentos, coefTexto, dataCurta, euros, hoje, percentagem, situacao, somarDias } from '@/lib/rendas'
import { AnularEnvios } from '../anular'
import { Ano } from './ano'
import { Coeficiente } from './coeficiente'
import { MarcarEnviadas } from './marcar'

export default async function Aumentos({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const pedido = Number((await searchParams).ano)
  const ano = pedido >= 2000 && pedido <= 2100 ? pedido : anoDosAumentos(dia)
  const { linhas, k } = await lerAumentos(ano)
  const pintadas = linhas.map(l => ({ ...l, sit: situacao(l.a, dia) }))
  const comCarta = linhas.filter(l => l.a.tipo === 'previsto' && !l.falta.length)

  return (
    <>
      <p><Link href="/">← Prédio</Link></p>
      <div className="cab"><h1>Coeficiente e cartas de {ano}</h1>
        <Ano ano={ano} atual={atual} rotulo="Mudar de ano" /></div>

      <div className="cartao"><h2>Coeficiente de {ano} {k && <span className="et ok">{coefTexto(k.valor)} ({percentagem(k.valor)})</span>}</h2>
        {k?.aviso && k.dr_numero ? <>
          <p className="suave">Aviso n.º {k.aviso}, Diário da República n.º {k.dr_numero} de {dataCurta(k.data_dr)}</p>
          <details><summary>Alterar ou procurar outra vez</summary><Coeficiente key={ano} ano={ano} atual={atual} k={k} /></details>
        </> : <Coeficiente key={ano} ano={ano} atual={atual} k={k} />}</div>

      {/* Fora da tabela porque cada linha já tem o seu formulário. */}
      <form id="cartas" action="/cartas" method="get"><input type="hidden" name="ano" value={ano} /></form>
      <div className="cartao">
        <h2>Várias cartas de uma vez</h2>
        <p className="suave">Escolhe as frações e a data, descarrega as cartas em Word e, depois de as enviares, marca-as aqui. Os pagamentos confirmam-se em cada fração. A carta tem de chegar ao inquilino pelo menos 30 dias antes de a nova renda começar.</p>
        <div className="acoes">
          <label>Data das cartas<input form="cartas" type="date" name="data" defaultValue={dia} required /></label>
          <button form="cartas" disabled={!comCarta.length}>Ver e descarregar</button>
          <MarcarEnviadas formulario="cartas" desligado={!comCarta.length} />
        </div>
        <AnularEnvios cartas={linhas.map(l => ({ nome: l.u.nome, renda: l.a.tipo === 'enviado' ? l.a.renda : undefined }))} />
        <div className="rolar cima-4"><table>
          <thead><tr><th /><th>Fração</th><th className="n">Renda atual</th><th className="n">Nova renda</th><th>Em vigor em</th><th>Receber até</th><th>Situação</th></tr></thead>
          <tbody>{pintadas.map(({ u, c, a, falta, sit }) => (
            <tr key={c.id} className={sit.cor}>
              <td>{a.tipo === 'previsto' && !falta.length && <input form="cartas" type="checkbox" name="c" value={c.id} aria-label={`Escolher ${u.nome}`} defaultChecked={a.limite >= dia && a.limite <= somarDias(dia, 45)} />}</td>
              <td className="titulo"><Link href={`/fracao/${u.id}#aumento`}><b>{u.nome}</b></Link><div className="suave peq">{c.inquilino}</div></td>
              {a.tipo === 'nao' ? <td colSpan={5} className="suave bloco">{a.motivo}</td> : <>
                <td className="n" data-t="Renda atual">{euros(a.base.valor)}</td>
                <td className="n" data-t="Nova renda"><b>{euros(a.valor)}</b></td>
                <td data-t="Em vigor em">{dataCurta(a.inicio)}</td>
                <td data-t="Receber até">{dataCurta(a.limite)}</td>
                <td data-t="Situação">{falta.length && a.tipo === 'previsto' ? <span className="et av">Falta: {falta.join(', ')}</span>
                  : <span className={`et ${{ verde: 'ok', amarelo: 'av', vermelho: 'er', '': '' }[sit.cor]}`}>{sit.texto || (a.tipo === 'previsto' ? 'Por enviar' : a.renda!.data_carta ? 'Carta enviada' : 'Renda registada')}</span>}</td>
              </>}
            </tr>))}</tbody>
        </table></div>
      </div>
    </>
  )
}
