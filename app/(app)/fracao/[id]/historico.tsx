import Link from 'next/link'
import { apagarDespesa, apagarOcorrencia, apagarRenda, guardarDespesa, novaRenda, resolverOcorrencia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { TextoEditavel } from '@/app/texto'
import { faltaNaCarta } from '@/lib/carta'
import { MAX_ANEXO } from '@/lib/despesas'
import type { Evento } from '@/lib/historico'
import { aplicar, coefTexto, dataCurta, euros, MESES, mesAno, porConfirmar, type Coeficiente, type Contrato, type Renda, type Unidade } from '@/lib/rendas'

const mes = (d: string) => `${MESES[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${d.slice(0, 4)}`
/** Um título breve. O texto inteiro fica nos detalhes. */
const curto = (t: string) => { const linha = t.split('\n')[0]; return linha.length > 60 ? `${linha.slice(0, 60).trimEnd()}…` : linha }

type Partes = { ponto: string; titulo: string; lado?: React.ReactNode; detalhes: React.ReactNode; botoes?: React.ReactNode }

/** O que cada acontecimento mostra: uma linha curta e, ao abrir, os detalhes e os botões. */
function partes(e: Evento, u: Unidade, carta: (r: Renda, c: Contrato) => string | null, dia: string): Partes {
  const id = (n: number) => <input type="hidden" name="id" value={n} />
  if (e.tipo === 'saida') return { ponto: 'pessoa', titulo: `Saiu ${e.c.inquilino}`, detalhes: dataCurta(e.data) }
  if (e.tipo === 'despesa') return {
    ponto: 'obras', titulo: e.d.descricao, lado: `€ ${euros(e.d.valor)}`, detalhes: <>{dataCurta(e.data)}. Conta nas despesas de {e.data.slice(0, 4)}.</>,
    botoes: <>{e.d.ficheiro && <a className="botao sec mini" href={`/api/anexo/${e.d.anexo}`} target="_blank" rel="noopener">Ver anexo</a>}
      <Link className="botao sec mini" href={`/despesas?ano=${e.data.slice(0, 4)}&editar=${e.d.id}#d${e.d.id}`}>Editar em Contas</Link>
      <Formulario acao={apagarDespesa} botao="Apagar" classe="mau" mini confirmar={`Apagar "${e.d.descricao}", de € ${euros(e.d.valor)}? Também sai das Contas, com o anexo, e não dá para desfazer.`}>{id(e.d.id)}</Formulario></>,
  }
  if (e.tipo === 'ocorrencia') return {
    ponto: 'queixas', titulo: curto(e.o.texto), lado: <span className={`et ${e.o.resolvida_em ? 'ok' : 'av'}`}>{e.o.resolvida_em ? 'Resolvida' : 'Por resolver'}</span>,
    detalhes: <><div>{e.o.tipo} de {dataCurta(e.data)}{e.o.resolvida_em && `, resolvida em ${dataCurta(e.o.resolvida_em)}`}</div>{curto(e.o.texto) !== e.o.texto && <div className="notas">{e.o.texto}</div>}</>,
    botoes: <><Formulario acao={resolverOcorrencia} botao={e.o.resolvida_em ? 'Reabrir' : 'Resolvida'} classe="sec" mini>{id(e.o.id)}{e.o.resolvida_em && <input type="hidden" name="reabrir" value="1" />}</Formulario>
      <Formulario acao={apagarOcorrencia} botao="Apagar" classe="mau" mini confirmar={`Apagar "${e.o.texto}"? Não dá para desfazer.`}>{id(e.o.id)}</Formulario></>,
  }

  const r = e.r, editar = r && <Link className="botao sec mini" href={`/fracao/${u.id}?renda=${r.id}`}>Editar</Link>
  const nota = r && <TextoEditavel campo="nota" id={r.id} valor={r.nota} nome={`Nota da renda de ${dataCurta(r.inicio)}`} vazio="Acrescentar nota" />
  if (e.tipo === 'entrada') return { ponto: 'pessoa', titulo: `Entrou ${e.c.inquilino}`, lado: r && `€ ${euros(r.valor)}`, detalhes: <><div>{dataCurta(e.data)}{r && `, com a renda inicial de € ${euros(r.valor)}`}</div>{nota}</>, botoes: editar }

  const { ant } = e, dif = ant ? Math.round((e.r.valor - ant.valor) * 100) / 100 : 0, verCarta = carta(e.r, e.c)
  const certo = ant && e.r.coeficiente ? aplicar(ant.valor, e.r.coeficiente) : null
  const conta = certo !== null && Math.abs(Math.round((e.r.valor - certo) * 100)) > 1 && <span className="et av">Pela conta: {euros(certo)}</span>
  return {
    ponto: 'rendas', titulo: `Renda ${dif > 0 ? 'sobe para' : dif < 0 ? 'desce para' : 'de'} € ${euros(e.r.valor)}`,
    lado: <>{conta}{porConfirmar(e.r) ? <span className="et av">Por confirmar</span> : e.r.inicio > dia && <span className="et">Futura</span>}{dif !== 0 && <span>{dif > 0 ? '+' : '−'} € {euros(Math.abs(dif))}</span>}</>,
    detalhes: <>
      <div>{e.r.inicio > dia ? 'Em vigor a partir de' : 'Em vigor desde'} {dataCurta(e.r.inicio)}{ant && `, antes € ${euros(ant.valor)}`}{e.r.coeficiente && `, coeficiente ${coefTexto(e.r.coeficiente)}`}</div>
      {e.r.data_carta && <div>Carta enviada em {dataCurta(e.r.data_carta)}{e.r.registo && `, registo ${e.r.registo}`}</div>}
      {e.r.pago_desde ? <div>A pagar desde {mesAno(e.r.pago_desde)}</div> : porConfirmar(e.r) && <div>Pagamento por confirmar</div>}
      {nota}</>,
    botoes: <>{verCarta && <Link className="botao sec mini" href={verCarta}>Ver carta</Link>}{editar}
      <Formulario acao={apagarRenda} botao="Apagar" classe="mau" mini confirmar={`Apagar a renda de € ${euros(e.r.valor)}, em vigor desde ${dataCurta(e.r.inicio)}${e.r.data_carta ? ', e o registo da carta' : ''}? Não dá para desfazer.`}>{id(e.r.id)}</Formulario></>,
  }
}

function Acontecimento({ e, p }: { e: Evento; p: Partes }) {
  return (
    <li><details>
      <summary><time dateTime={e.data}>{mes(e.data)}</time><i className={`ponto ${p.ponto}`} aria-hidden="true" /><span className="resumo"><b>{p.titulo}</b>{p.lado && <span className="lado">{p.lado}</span>}</span></summary>
      <div className="detalhes"><div>{p.detalhes}</div>{p.botoes && <div className="acoes centro">{p.botoes}</div>}</div>
    </details></li>
  )
}

export function Historico({ u, c, ks, eventos, dia }: { u: Unidade; c?: Contrato; ks: Coeficiente[]; eventos: Evento[]; dia: string }) {
  // A carta só se consegue voltar a escrever para o inquilino atual e com os dados do Aviso desse ano.
  const carta = (r: Renda, de: Contrato) => {
    const ano = Number(r.inicio.slice(0, 4))
    return r.data_carta && de.id === c?.id && !faltaNaCarta(u, de, ks.find(k => k.ano === ano)).length ? `/cartas?ano=${ano}&c=${de.id}&de=${u.id}` : null
  }
  return (
    <section className="parte" id="historico"><h2>Histórico</h2>
      {eventos.length ? <ul className="crono">{eventos.map(e => <Acontecimento key={e.chave} e={e} p={partes(e, u, carta, dia)} />)}</ul>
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
