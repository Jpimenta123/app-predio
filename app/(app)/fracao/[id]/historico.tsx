import Link from 'next/link'
import { apagarOcorrencia, apagarRenda, guardarDespesa, novaRenda, resolverOcorrencia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { TextoEditavel } from '@/app/texto'
import { MAX_ANEXO } from '@/lib/despesas'
import type { Evento, Grupo } from '@/lib/historico'
import { aplicar, coefTexto, dataCurta, euros, mesAno, porConfirmar, type Contrato, type Unidade } from '@/lib/rendas'
import { Troca } from '../../troca'

const FILTROS: { nome: string; ver?: Grupo }[] = [{ nome: 'Tudo' }, { nome: 'Rendas e cartas', ver: 'rendas' }, { nome: 'Obras e despesas', ver: 'obras' }, { nome: 'Queixas e tarefas', ver: 'queixas' }]

function Linha({ e, uid, dia }: { e: Evento; uid: number; dia: string }) {
  if (e.tipo === 'carta') return <div><b>Carta enviada</b>: {e.ant && <>€ {euros(e.ant.valor)} → </>}€ {euros(e.r.valor)}{e.r.registo && <div className="suave peq">Registo {e.r.registo}</div>}</div>
  if (e.tipo === 'despesa') return <>
    <div><b>{e.d.descricao}</b>, € {euros(e.d.valor)}</div>
    <div className="acoes centro">{e.d.ficheiro && <a className="botao sec mini" href={`/api/anexo/${e.d.anexo}`} target="_blank" rel="noopener">Ver anexo</a>}
      <Link className="botao sec mini" href={`/despesas?ano=${e.d.data.slice(0, 4)}&editar=${e.d.id}#d${e.d.id}`}>Editar em Contas</Link></div></>
  if (e.tipo === 'ocorrencia') return <>
    <div><span className="et">{e.o.tipo}</span> <span className="notas">{e.o.texto}</span>
      <div className="cima-1">{e.o.resolvida_em ? <span className="et ok">Resolvida em {dataCurta(e.o.resolvida_em)}</span> : <span className="et av">Por resolver</span>}</div></div>
    <div className="acoes centro">{e.o.resolvida_em && <Formulario acao={resolverOcorrencia} botao="Reabrir" classe="sec" mini><input type="hidden" name="id" value={e.o.id} /><input type="hidden" name="reabrir" value="1" /></Formulario>}
      <Formulario acao={apagarOcorrencia} botao="Apagar" classe="mau" mini confirmar={`Apagar "${e.o.texto}"? Não dá para desfazer.`}><input type="hidden" name="id" value={e.o.id} /></Formulario></div></>

  if (!('r' in e)) return <div>{e.tipo === 'entrada' ? 'Entrou' : 'Saiu'} <b>{e.c.inquilino}</b></div>

  const { r, ant } = e
  const certo = ant && r.coeficiente ? aplicar(ant.valor, r.coeficiente) : null
  return <>
    <div><b>Renda de € {euros(r.valor)}</b>{r.coeficiente && <span className="suave"> (coeficiente {coefTexto(r.coeficiente)})</span>}{' '}
      {r.inicio > dia && <span className="et">Futura</span>} {porConfirmar(r) && <span className="et av">Por confirmar</span>}
      {certo !== null && Math.abs(Math.round((r.valor - certo) * 100)) > 1 && <span className="et av">Pela conta: {euros(certo)}</span>}
      {r.pago_desde && <div className="suave peq">A pagar desde {mesAno(r.pago_desde)}</div>}
      <div className="peq"><TextoEditavel campo="nota" id={r.id} valor={r.nota} nome={`Nota da renda de ${dataCurta(r.inicio)}`} vazio="Acrescentar nota" /></div></div>
    <div className="acoes centro"><Link className="botao sec mini" href={`/fracao/${uid}?renda=${r.id}`}>Editar</Link>
      <Formulario acao={apagarRenda} botao="Apagar" classe="mau" mini confirmar={`Apagar a renda de € ${euros(r.valor)}, em vigor desde ${dataCurta(r.inicio)}? Não dá para desfazer.`}><input type="hidden" name="id" value={r.id} /></Formulario></div></>
}

export function Historico({ u, c, eventos, ver, dia }: { u: Unidade; c?: Contrato; eventos: Evento[]; ver?: string; dia: string }) {
  const filtro = FILTROS.find(f => f.ver && f.ver === ver)?.ver
  const linhas = filtro ? eventos.filter(e => e.grupo === filtro) : eventos
  return (
    <section className="parte" id="historico"><h2>Histórico</h2>
      <Troca nome="Filtrar o histórico" vistas={FILTROS.map(f => ({ nome: f.nome, para: `/fracao/${u.id}${f.ver ? `?ver=${f.ver}` : ''}`, ativa: f.ver === filtro }))} />
      {linhas.length ? <ul className="eventos">{linhas.map(e => <li key={e.chave}><span className="quando">{dataCurta(e.data)}</span><Linha e={e} uid={u.id} dia={dia} /></li>)}</ul>
        : <p className="suave cima-4">Ainda não há nada aqui.</p>}
      <div className="acoes cima-4">
        <details className="abre largo"><summary>Acrescentar obra ou despesa</summary>
          <Formulario key={eventos.length} acao={guardarDespesa} botao="Guardar">
            <input type="hidden" name="onde" value={u.nome} />
            <div className="grelha">
              <label>Data<input type="date" name="data" defaultValue={dia} required /></label>
              <label>Descrição<input name="descricao" maxLength={200} required /></label>
              <label>Valor (€)<input name="valor" inputMode="decimal" required /></label>
              <label>Fatura (opcional): PDF, JPG ou PNG até {MAX_ANEXO / 1024 / 1024} MB<input type="file" name="anexo" accept=".pdf,.jpg,.jpeg,.png" /></label>
            </div>
            <p className="suave peq">Também conta nas despesas, em Contas. Se não teve custo, regista-a em &quot;A fazer&quot; como tarefa já resolvida.</p>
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
    </section>
  )
}
