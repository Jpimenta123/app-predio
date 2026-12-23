import Link from 'next/link'
import { COR, dataCurta, euros } from '@/lib/rendas'
import type { Linha } from '@/lib/resumo'

/** As mesmas frações do desenho, em tabela. */
export function Lista({ linhas }: { linhas: Linha[] }) {
  return (
    <div className="cartao rolar"><table>
      <thead><tr><th>Fração</th><th>Inquilino</th><th>Início do contrato</th><th>Renegociação</th><th className="n">Renda atual</th><th>Próximo aumento</th><th className="n">Nova renda</th></tr></thead>
      <tbody>{linhas.map(({ u, c, futuro: entra, atual, prox, sit, faltaCoef, emOrdem, abertas }) => (
        <tr key={u.id} className={emOrdem ? 'verde' : sit.cor}>
          <td className="titulo"><Link href={`/fracao/${u.id}`}><b>{u.nome}</b></Link><div className="suave peq">{u.codigo}</div></td>
          <td className="bloco">{c ? c.inquilino : <span className="et av">Vaga</span>}
            {entra && <div className="suave peq">Entra {entra.inquilino} a {dataCurta(entra.inicio)}</div>}
            {abertas.length > 0 && <div><span className="et">{abertas.length} por resolver</span></div>}</td>
          <td data-t="Início do contrato">{c ? dataCurta(c.inicio) : '—'}</td>
          <td data-t="Renegociação">{c?.renegociacao ? dataCurta(c.renegociacao) : '—'}</td>
          <td className="n" data-t="Renda atual">{atual ? euros(atual.valor) : '—'}</td>
          <td data-t="Próximo aumento"><span>{prox && dataCurta(prox.inicio)} {sit.texto ? <span className={`et ${COR[sit.cor]}`}>{sit.texto}</span> : faltaCoef ? <span className="et av">Falta o coeficiente</span> : emOrdem ? <span className="et ok">Tudo em ordem</span> : !prox && '—'}</span></td>
          <td className="n" data-t="Nova renda">{prox ? euros(prox.valor) : '—'}</td>
        </tr>))}</tbody>
    </table></div>
  )
}
