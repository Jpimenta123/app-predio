import { guardarDespesa, guardarOcorrencia, novaRenda, resolverOcorrencia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { MAX_ANEXO } from '@/lib/despesas'
import { TIPOS_OCORRENCIA } from '@/lib/historico'
import { dataCurta, type Coeficiente } from '@/lib/rendas'
import type { Linha } from '@/lib/resumo'
import { Aumento } from './aumento'

/** O que falta tratar: o aumento em curso, tarefas e queixas. Também é aqui que se acrescenta tudo. O que fica feito passa ao histórico. */
export function AFazer({ l, ks, total, dia }: { l: Linha; ks: Coeficiente[]; total: number; dia: string }) {
  const { u, c, abertas } = l, nada = !abertas.length && !l.prox && !l.motivo.startsWith('Falta')
  return (
    <section className="parte" id="a-fazer"><h2>A fazer</h2>
      <div className="acoes cima-3">
        <details className="abre largo"><summary>Acrescentar tarefa ou queixa</summary>
          <Formulario key={total} acao={guardarOcorrencia} botao="Guardar">
            <input type="hidden" name="unidade_id" value={u.id} />
            <div className="grelha">
              <label>O que é<select name="tipo">{TIPOS_OCORRENCIA.map(t => <option key={t}>{t}</option>)}</select></label>
              <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
              <label className="larga">Descrição<textarea name="texto" rows={2} maxLength={1000} required /></label>
              <label className="larga opcao"><input type="checkbox" name="feita" /> Já está resolvida</label>
            </div>
          </Formulario></details>
        <details className="abre largo"><summary>Acrescentar obra ou despesa</summary>
          <Formulario key={total} acao={guardarDespesa} botao="Guardar">
            <input type="hidden" name="onde" value={u.nome} />
            <div className="grelha">
              <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
              <label>Descrição<input name="descricao" maxLength={200} required /></label>
              <label>Valor (€)<input name="valor" inputMode="decimal" required /></label>
              <label>Fatura (opcional): PDF, JPG ou PNG até {MAX_ANEXO / 1024 / 1024} MB<input type="file" name="anexo" accept=".pdf,.jpg,.jpeg,.png" /></label>
            </div>
            <p className="suave peq">Também conta nas despesas, em Contas. Se não teve custo, regista-a como tarefa já resolvida.</p>
          </Formulario></details>
        {c && <details className="abre largo"><summary>Acrescentar renda à mão</summary>
          <Formulario key={c.rendas.length} acao={novaRenda} botao="Guardar">
            <input type="hidden" name="contrato_id" value={c.id} />
            <div className="grelha">
              <label>Em vigor desde<input type="date" name="inicio" required /></label>
              <label>Renda (€)<input name="valor" inputMode="decimal" required /></label>
              <label>Coeficiente (opcional)<input name="coeficiente" inputMode="decimal" placeholder="1,0256" /></label>
              <label>Nota<input name="nota" /></label>
            </div>
          </Formulario></details>}
      </div>
      <Aumento l={l} ks={ks} dia={dia} />
      {abertas.length > 0 && <ul className="eventos">{abertas.map(o => (
        <li key={o.id}><span className="quando">{dataCurta(o.data)}</span>
          <div><span className="et">{o.tipo}</span> <span className="notas">{o.texto}</span></div>
          <Formulario acao={resolverOcorrencia} botao="Resolvida" classe="sec" mini><input type="hidden" name="id" value={o.id} /></Formulario></li>))}</ul>}
      {nada && <p className="suave">Nada por resolver.</p>}
    </section>
  )
}
