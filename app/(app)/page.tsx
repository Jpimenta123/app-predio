import Link from 'next/link'
import { lerCoeficientes, lerDefinicoes, lerUnidades } from '@/lib/bd'
import { aumentoDoAno, contratoAtivo, dataCurta, euros, hoje, rendaEm, somarDias, type Arredondamento } from '@/lib/rendas'

export default async function Rendas() {
  const [us, ks, d] = await Promise.all([lerUnidades(), lerCoeficientes(), lerDefinicoes()])
  const dia = hoje(), anoAtual = Number(dia.slice(0, 4))
  const linhas = us.map(u => {
    const c = contratoAtivo(u, dia)
    const atual = c && rendaEm(c, dia)
    // Próximo aumento: o primeiro ainda por entrar em vigor, este ano ou no seguinte.
    const prox = c && [anoAtual, anoAtual + 1]
      .map(a => aumentoDoAno(c, a, ks.find(k => k.ano === a)?.valor ?? null, d.arredondamento as Arredondamento))
      .find(a => a.tipo !== 'nao' && a.inicio > dia)
    return { u, c, atual, prox: prox && prox.tipo !== 'nao' ? prox : undefined }
  })
  const total = linhas.reduce((s, l) => s + (l.atual?.valor ?? 0), 0)
  const futuro = linhas.reduce((s, l) => s + (l.prox?.valor ?? l.atual?.valor ?? 0), 0)
  const vagas = linhas.filter(l => !l.c).length
  const urgentes = linhas.filter(l => l.prox?.tipo === 'previsto' && l.prox.limite <= somarDias(dia, 45))

  if (!us.length) return (
    <div className="cartao"><h2>Ainda não há dados</h2>
      <p>Vai a <Link href="/definicoes">Definições</Link> e carrega o ficheiro com os dados do prédio.</p></div>
  )
  return (
    <>
      <div className="cab"><h1>Rendas</h1><span className="suave">{dataCurta(dia)}</span></div>
      {urgentes.length > 0 && (
        <div className="caixa">
          <b>Cartas a enviar em breve:</b>{' '}
          {urgentes.map(l => `${l.u.nome} (recebida até ${dataCurta(l.prox!.limite)})`).join(', ')}.{' '}
          <Link href={`/aumentos?ano=${urgentes[0].prox!.inicio.slice(0, 4)}`}>Tratar das cartas</Link>
        </div>
      )}
      <div className="totais">
        <div className="cartao"><span className="suave">Total mensal atual</span><strong>€ {euros(total)}</strong></div>
        <div className="cartao"><span className="suave">Total depois dos próximos aumentos</span><strong>€ {euros(futuro)}</strong></div>
        <div className="cartao"><span className="suave">Frações vagas</span><strong>{vagas} de {us.length}</strong></div>
      </div>
      <div className="cartao rolar"><table>
        <thead><tr><th>Fração</th><th>Inquilino</th><th>Início do contrato</th><th>Renegociação</th><th className="n">Renda atual</th><th>Próximo aumento</th><th className="n">Nova renda</th></tr></thead>
        <tbody>{linhas.map(({ u, c, atual, prox }) => (
          <tr key={u.id}>
            <td><Link href={`/fracao/${u.id}`}><b>{u.nome}</b></Link><div className="suave peq">{u.codigo}</div></td>
            <td>{c ? c.inquilino : <span className="et av">Vaga</span>}</td>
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
