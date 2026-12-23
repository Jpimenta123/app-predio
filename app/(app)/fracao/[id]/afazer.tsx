import Link from 'next/link'
import { guardarDespesa, guardarOcorrencia, novaRenda } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { MAX_ANEXO } from '@/lib/despesas'
import { curto, TIPOS_OCORRENCIA } from '@/lib/historico'
import { anoDosAumentos, COR, dataCurta, euros } from '@/lib/rendas'
import type { Linha } from '@/lib/resumo'
import { CriarNova } from './nova'

function novas({ u, c }: Linha, dia: string) {
  return [
    ...TIPOS_OCORRENCIA.map(tipo => ({ nome: tipo, form: (
      <Formulario acao={guardarOcorrencia} botao="Guardar">
        <input type="hidden" name="unidade_id" value={u.id} /><input type="hidden" name="tipo" value={tipo} />
        <div className="grelha">
          <label className="larga">Descrição<textarea name="texto" rows={2} maxLength={1000} required /></label>
          <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
          <label className="larga opcao"><input type="checkbox" name="feita" /> Já está resolvida</label>
        </div>
      </Formulario>) })),
    { nome: 'Obra ou despesa', form: (
      <Formulario acao={guardarDespesa} botao="Guardar">
        <input type="hidden" name="onde" value={u.nome} />
        <div className="grelha">
          <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
          <label>Descrição<input name="descricao" maxLength={200} required /></label>
          <label>Valor (€)<input name="valor" inputMode="decimal" required /></label>
          <label>Fatura (opcional): PDF, JPG ou PNG até {MAX_ANEXO / 1024 / 1024} MB<input type="file" name="anexo" accept=".pdf,.jpg,.jpeg,.png" /></label>
        </div>
        <p className="suave peq">Vai para o histórico e conta nas despesas, em Contas. Se não teve custo, cria uma tarefa já resolvida.</p>
      </Formulario>) },
    ...(c ? [{ nome: 'Renda', form: (
      <Formulario acao={novaRenda} botao="Guardar">
        <input type="hidden" name="contrato_id" value={c.id} />
        <div className="grelha">
          <label>Em vigor desde<input type="date" name="inicio" required /></label>
          <label>Renda (€)<input name="valor" inputMode="decimal" required /></label>
          <label>Coeficiente (opcional)<input name="coeficiente" inputMode="decimal" placeholder="1,0256" /></label>
          <label>Nota<input name="nota" /></label>
        </div>
        <p className="suave peq">Só para uma renda sem carta. Para enviar uma carta, abre o aumento na lista.</p>
      </Formulario>) }] : []),
  ]
}

/** O que falta fazer nesta fração, em lista. Cada linha abre a página dessa tarefa. O que fica feito passa ao histórico. */
export function AFazer({ l, total, dia }: { l: Linha; total: number; dia: string }) {
  const { u, prox: a, sit, faltaCoef, abertas } = l, ano = anoDosAumentos(dia)
  const itens = [
    ...(a && sit.texto ? [{ chave: 'aumento', para: `/fracao/${u.id}/aumento`, cor: sit.cor, titulo: a.tipo === 'previsto' ? `Enviar carta do aumento de ${a.inicio.slice(0, 4)}` : `Confirmar pagamento do aumento de ${a.inicio.slice(0, 4)}`,
      detalhe: a.tipo === 'previsto' ? `Tem de chegar até ${dataCurta(a.limite)}` : `€ ${euros(a.valor)} a partir de ${dataCurta(a.inicio)}`,
      etiqueta: sit.cor === 'vermelho' && sit.texto }] : []),
    ...(faltaCoef ? [{ chave: 'coef', para: `/aumentos?ano=${ano}`, cor: 'amarelo' as const, titulo: `Preencher o coeficiente de ${ano}`, detalhe: 'Falta para calcular o aumento', etiqueta: false as const }] : []),
    ...abertas.map(o => ({ chave: `o${o.id}`, para: `/fracao/${u.id}/tarefa/${o.id}`, cor: '' as const, titulo: curto(o.texto), detalhe: `${o.tipo} de ${dataCurta(o.data)}`, etiqueta: false as const })),
  ]
  return (
    <section className="parte" id="a-fazer"><h2>A fazer</h2>
      <CriarNova key={total} opcoes={novas(l, dia)} />
      {itens.length ? <ul className="fazer">{itens.map(i => (
        <li key={i.chave} className={i.cor}><Link href={i.para}><span className="nome">{i.titulo}</span><span className="suave">{i.detalhe}</span>{i.etiqueta && <span className={`et ${COR[i.cor]}`}>{i.etiqueta}</span>}</Link></li>))}</ul>
        : <p className="suave cima-4">Nada por fazer.</p>}
    </section>
  )
}
