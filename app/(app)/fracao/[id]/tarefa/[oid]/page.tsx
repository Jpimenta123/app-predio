import Link from 'next/link'
import { notFound } from 'next/navigation'
import { apagarOcorrencia, resolverOcorrencia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { curto } from '@/lib/historico'
import { dataCurta } from '@/lib/rendas'
import { lerResumo } from '@/lib/resumo'

/** Uma tarefa ou queixa de uma fração. */
export default async function Tarefa({ params }: { params: Promise<{ id: string; oid: string }> }) {
  const [{ id, oid }, { linhas, ocorrencias }] = await Promise.all([params, lerResumo()])
  const u = linhas.find(l => String(l.u.id) === id)?.u, o = ocorrencias.find(x => String(x.id) === oid && x.onde === u?.nome)
  if (!u || !o) notFound()
  const campos = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="voltar" value={u.id} /></>
  return (
    <>
      <p><Link href={`/fracao/${u.id}`}>← {u.nome}</Link></p>
      <div className="cab"><div><h1>{curto(o.texto)}</h1><span className="suave">{o.tipo} de {dataCurta(o.data)}</span></div>
        <span className={`et ${o.resolvida_em ? 'ok' : 'av'}`}>{o.resolvida_em ? `Resolvida em ${dataCurta(o.resolvida_em)}` : 'Por resolver'}</span></div>
      {curto(o.texto) !== o.texto && <p className="notas">{o.texto}</p>}
      <div className="acoes centro">
        <Formulario acao={resolverOcorrencia} botao={o.resolvida_em ? 'Reabrir' : 'Marcar como resolvida'}>{campos}{o.resolvida_em && <input type="hidden" name="reabrir" value="1" />}</Formulario>
        <Formulario acao={apagarOcorrencia} botao="Apagar" classe="mau" confirmar={`Apagar "${curto(o.texto)}"? Não dá para desfazer.`}>{campos}</Formulario>
      </div>
    </>
  )
}
