import Link from 'next/link'
import { dataCurta, euros } from '@/lib/rendas'
import type { Linha } from '@/lib/resumo'

/** As mesmas frações do desenho, em tabela. */
export function Lista({ linhas }: { linhas: Linha[] }) {
  return (
    <div className="cartao rolar"><table>
      <thead><tr><th>Fração</th><th>Inquilino</th><th>Início do contrato</th><th>Renegociação</th><th className="n">Renda atual</th><th>Próximo aumento</th><th className="n">Nova renda</th></tr></thead>
      <tbody>{linhas.map(({ u, c, futuro: entra, atual, prox, sit, emOrdem, abertas }) => (
        <tr key={u.id} className={emOrdem ? 'verde' : sit.cor}>
          <td className="titulo"><Link href={`/fracao/${u.id}`}><b>{u.nome}</b></Link><div className="suave peq">{u.codigo}</div></td>
          <td className="bloco">{c ? c.inquilino : <span className="et av">Vaga</span>}
            {entra && <div className="suave peq">Entra {entra.inquilino} a {dataCurta(entra.inicio)}</div>}
            {abertas.length > 0 && <div><span className="et">{abertas.length} por resolver</span></div>}</td>
          <td data-t="Início do contrato">{c ? dataCurta(c.inicio) : '—'}</td>
          <td data-t="Renegociação">{c?.renegociacao ? dataCurta(c.renegociacao) : '—'}</td>
          <td className="n" data-t="Renda atual">{atual ? euros(atual.valor) : '—'}</td>
          <td data-t="Próximo aumento">{!prox ? (emOrdem ? <span className="et ok">Tudo em ordem</span> : '—') : <span>{dataCurta(prox.inicio)} <span className={`et ${sit.cor === 'vermelho' ? 'er' : sit.cor ? 'av' : prox.tipo === 'enviado' || emOrdem ? 'ok' : ''}`}>{sit.cor ? sit.texto : prox.renda ? (prox.renda.data_carta ? 'Carta enviada' : 'Renda registada') : emOrdem ? 'Tudo em ordem' : 'Por enviar'}</span></span>}</td>
          <td className="n" data-t="Nova renda">{prox ? euros(prox.valor) : '—'}</td>
        </tr>))}</tbody>
    </table></div>
  )
}
