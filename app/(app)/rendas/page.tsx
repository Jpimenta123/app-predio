import Link from 'next/link'
import { redirect } from 'next/navigation'
import { dataCurta, euros } from '@/lib/rendas'
import { lerResumo } from '@/lib/resumo'

export default async function Rendas() {
  const { dia, linhas, total, futuro, vagas } = await lerResumo()
  if (!linhas.length) redirect('/')
  return (
    <>
      <div className="cab"><h1>Rendas</h1><span className="suave">{dataCurta(dia)}</span></div>
      <div className="totais">
        <div className="cartao"><span className="suave">Total mensal atual</span><strong>€ {euros(total)}</strong></div>
        <div className="cartao"><span className="suave">Total depois dos próximos aumentos</span><strong>€ {euros(futuro)}</strong></div>
        <div className="cartao"><span className="suave">Frações vagas</span><strong>{vagas} de {linhas.length}</strong></div>
      </div>
      <div className="cartao rolar"><table>
        <thead><tr><th>Fração</th><th>Inquilino</th><th>Início do contrato</th><th>Renegociação</th><th className="n">Renda atual</th><th>Próximo aumento</th><th className="n">Nova renda</th></tr></thead>
        <tbody>{linhas.map(({ u, c, futuro: entra, atual, prox }) => (
          <tr key={u.id}>
            <td><Link href={`/fracao/${u.id}`}><b>{u.nome}</b></Link><div className="suave peq">{u.codigo}</div></td>
            <td>{c ? c.inquilino : <span className="et av">Vaga</span>}
              {entra && <div className="suave peq">Entra {entra.inquilino} a {dataCurta(entra.inicio)}</div>}</td>
            <td>{c ? dataCurta(c.inicio) : ''}</td>
            <td>{c?.renegociacao ? dataCurta(c.renegociacao) : ''}</td>
            <td className="n">{atual ? euros(atual.valor) : ''}</td>
            <td>{prox && <>{dataCurta(prox.inicio)} <span className={`et ${prox.tipo === 'enviado' ? 'ok' : ''}`}>{prox.tipo === 'enviado' ? 'Carta enviada' : 'Por enviar'}</span></>}</td>
            <td className="n">{prox ? euros(prox.valor) : ''}</td>
          </tr>))}</tbody>
        <tfoot><tr><td colSpan={4}>Total mensal</td><td className="n">{euros(total)}</td><td /><td className="n">{euros(futuro)}</td></tr></tfoot>
      </table></div>
    </>
  )
}
