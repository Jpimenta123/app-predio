import Link from 'next/link'
import { anularEnvios, apagarRenda, marcarEnviada } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerAumentos } from '@/lib/lote'
import { coefTexto, dataCurta, euros, hoje, mesAno, percentagem, situacao, somarDias } from '@/lib/rendas'
import { ComecouAPagar } from '../pagamento'
import { Ano } from './ano'
import { Coeficiente } from './coeficiente'

export default async function Aumentos({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const pedido = Number((await searchParams).ano)
  // O coeficiente do ano seguinte sai em setembro ou outubro.
  const ano = pedido >= 2000 && pedido <= 2100 ? pedido : Number(dia.slice(5, 7)) >= 9 ? atual + 1 : atual
  const { linhas, k } = await lerAumentos(ano)
  const pintadas = linhas.map(l => ({ ...l, sit: situacao(l.a, dia) }))
  const porData = Map.groupBy(linhas.flatMap(l => (l.a.tipo === 'enviado' && l.a.renda?.data_carta && !l.a.renda.pago_desde ? [{ nome: l.u.nome, data: l.a.renda.data_carta }] : [])), x => x.data)
  // Só na semana seguinte à data da carta, enquanto pode ter sido engano.
  const varias = [...porData].filter(([d, xs]) => xs.length > 1 && d >= somarDias(dia, -7))
  const comCarta = linhas.filter(l => l.a.tipo === 'previsto' && !l.falta.length)

  return (
    <>
      <div className="cab"><h1>Aumentos de {ano}</h1>
        <Ano ano={ano} atual={atual} rotulo="Mudar de ano" /></div>

      <div className="cartao"><h2>1. Coeficiente de {ano} {k && <span className="et ok">{coefTexto(k.valor)} ({percentagem(k.valor)})</span>}</h2>
        {k?.aviso && k.dr_numero ? <>
          <p className="suave">Aviso n.º {k.aviso}, Diário da República n.º {k.dr_numero} de {dataCurta(k.data_dr)}</p>
          <details><summary>Alterar ou procurar outra vez</summary><Coeficiente key={ano} ano={ano} atual={atual} k={k} /></details>
        </> : <Coeficiente key={ano} ano={ano} atual={atual} k={k} />}</div>

      {/* Fora da tabela porque cada linha já tem o seu formulário. */}
      <form id="cartas" action="/cartas" method="get"><input type="hidden" name="ano" value={ano} /></form>
      <div className="cartao">
        <h2>2. Cartas</h2>
        <p className="suave">Escolhe as frações e a data, vê as cartas e descarrega-as em Word. A carta tem de chegar ao inquilino pelo menos 30 dias antes de a nova renda começar.</p>
        <div className="acoes">
          <label>Data das cartas<input form="cartas" type="date" name="data" defaultValue={dia} required /></label>
          <button form="cartas" disabled={!comCarta.length}>Ver cartas escolhidas</button>
        </div>
        {varias.map(([d, xs]) => (
          <div key={d} className="caixa anular"><span>{xs.length} cartas marcadas como enviadas em {dataCurta(d)}. Foi engano?</span>
            <Formulario acao={anularEnvios} botao={`Anular as ${xs.length}`} classe="mau" mini confirmar={`Anular o envio destas ${xs.length} cartas?\n\n${xs.map(x => x.nome).join(', ')}\n\nVoltam a "Marcar como enviada". O resto não muda.`}>
              <input type="hidden" name="ano" value={ano} /><input type="hidden" name="data_carta" value={d} /></Formulario></div>))}
        <ul className="legenda">
          <li className="verde">Já paga a nova renda</li>
          <li className="amarelo">Está na altura de enviar a carta ou de confirmar o pagamento</li>
          <li className="vermelho">O prazo passou: carta por enviar ou nova renda por pagar</li>
        </ul>
        <div className="rolar" style={{ marginTop: 16 }}><table>
          <thead><tr><th /><th>Fração</th><th className="n">Renda atual</th><th className="n">Nova renda</th><th>Em vigor em</th><th>Receber até</th><th>3. Depois de enviar</th></tr></thead>
          <tbody>{pintadas.map(({ u, c, a, falta, sit }) => (
            <tr key={c.id} className={sit.cor}>
              <td>{a.tipo === 'previsto' && !falta.length && <input form="cartas" type="checkbox" name="c" value={c.id} aria-label={`Escolher ${u.nome}`} defaultChecked={a.limite >= dia && a.limite <= somarDias(dia, 45)} />}</td>
              <td className="titulo"><Link href={`/fracao/${u.id}`}><b>{u.nome}</b></Link><div className="suave peq">{c.inquilino}</div></td>
              {a.tipo === 'nao' ? <td colSpan={5} className="suave bloco">{a.motivo}</td> : <>
                <td className="n" data-t="Renda atual">{euros(a.base.valor)}</td>
                <td className="n" data-t="Nova renda"><div><b>{euros(a.valor)}</b><div className="suave peq">+{euros(a.valor - a.base.valor)}</div></div></td>
                <td data-t="Em vigor em"><div>{dataCurta(a.inicio)}{a.inicio !== a.habitual && <div className="suave peq">Seria a {dataCurta(a.habitual)}, mas a carta já não chega a tempo. Se já a enviaste, regista a data verdadeira.</div>}</div></td>
                <td data-t="Receber até"><div>{dataCurta(a.limite)}{a.tipo === 'previsto' && sit.cor && <div><span className={`et ${sit.cor === 'vermelho' ? 'er' : 'av'}`}>{sit.texto}</span></div>}</div></td>
                <td className="bloco">{a.tipo === 'enviado' ? <>
                    <span className="et ok">{a.renda!.data_carta ? `Enviada em ${dataCurta(a.renda!.data_carta)}` : 'Renda registada'}</span>
                    {sit.cor && sit.cor !== 'verde' && <div style={{ marginTop: 4 }}><span className={`et ${sit.cor === 'vermelho' ? 'er' : 'av'}`}>{sit.texto}</span></div>}
                    {a.renda!.registo && <div className="suave peq">{a.renda!.registo}</div>}
                    {a.renda!.pago_desde && <div className="peq">Paga a nova renda desde {mesAno(a.renda!.pago_desde)}</div>}
                    {a.renda!.data_carta && !a.renda!.pago_desde && <div style={{ marginTop: 8 }}><ComecouAPagar r={a.renda!} /></div>}
                    {a.renda!.data_carta && <div className="acoes" style={{ marginTop: 6 }}>
                      {!falta.length && <Link className="peq" href={`/cartas?ano=${ano}&c=${c.id}`}>Ver carta</Link>}
                      <Formulario acao={apagarRenda} botao="Anular envio" classe="mau" mini confirmar={`Anular o registo de envio de ${u.nome}? A nova renda deixa de entrar em vigor.`}><input type="hidden" name="id" value={a.renda!.id} /></Formulario></div>}
                  </> : falta.length ? <span className="et av">Falta: {falta.join(', ')}</span> : (
                  <details><summary className="peq">Marcar como enviada</summary>
                    <Formulario acao={marcarEnviada} botao="Confirmar envio" mini>
                      <input type="hidden" name="contrato_id" value={c.id} /><input type="hidden" name="ano" value={ano} />
                      <label>Data da carta<input type="date" name="data_carta" defaultValue={dia} required /></label>
                      <label style={{ margin: '8px 0' }}>Registo dos CTT (opcional)<input name="registo" /></label>
                    </Formulario></details>)}</td>
              </>}
            </tr>))}</tbody>
        </table></div>
      </div>
    </>
  )
}
