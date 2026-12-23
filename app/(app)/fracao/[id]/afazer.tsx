import { guardarOcorrencia, resolverOcorrencia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { TIPOS_OCORRENCIA, type Ocorrencia } from '@/lib/historico'
import { dataCurta } from '@/lib/rendas'

/** Tarefas e queixas por resolver. As resolvidas ficam no histórico. */
export function AFazer({ uid, abertas, total, dia }: { uid: number; abertas: Ocorrencia[]; total: number; dia: string }) {
  return (
    <section className="parte" id="a-fazer"><h2>A fazer</h2>
      {abertas.length ? <ul className="eventos">{abertas.map(o => (
        <li key={o.id}><span className="quando">{dataCurta(o.data)}</span>
          <div><span className="et">{o.tipo}</span> <span className="notas">{o.texto}</span></div>
          <Formulario acao={resolverOcorrencia} botao="Resolvida" classe="sec" mini><input type="hidden" name="id" value={o.id} /></Formulario></li>))}</ul>
        : <p className="suave">Nada por resolver.</p>}
      <details className="abre largo"><summary>Acrescentar tarefa ou queixa</summary>
        <Formulario key={total} acao={guardarOcorrencia} botao="Guardar">
          <input type="hidden" name="unidade_id" value={uid} />
          <div className="grelha">
            <label>O que é<select name="tipo">{TIPOS_OCORRENCIA.map(t => <option key={t}>{t}</option>)}</select></label>
            <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
            <label className="larga">Descrição<textarea name="texto" rows={2} maxLength={1000} required /></label>
            <label className="larga opcao"><input type="checkbox" name="feita" /> Já está resolvida</label>
          </div>
        </Formulario></details>
    </section>
  )
}
