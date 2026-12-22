import Link from 'next/link'
import { notFound } from 'next/navigation'
import { apagarRenda, guardarFracao, novaRenda, novoContrato } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDefinicoes } from '@/lib/bd'
import { lerResumo } from '@/lib/resumo'
import { aplicar, coefTexto, dataCurta, euros, hoje, type Arredondamento, type Contrato } from '@/lib/rendas'

function CamposInquilino({ c }: { c?: Contrato }) {
  return <>
    <label>Nome completo (sai na carta)<input name="inquilino" defaultValue={c?.inquilino} required /></label>
    <label>Tratamento no endereço<input name="tratamento" defaultValue={c?.tratamento ?? 'Ex.mo Senhor'} list="tratamentos" /></label>
    <label>Saudação<input name="saudacao" defaultValue={c?.saudacao ?? 'Exmo. Senhor,'} list="saudacoes" /></label>
    <label className="larga">Morada para a carta<textarea name="morada" rows={3} defaultValue={c?.morada} /></label>
  </>
}

function Historico({ c, modo }: { c: Contrato; modo: Arredondamento }) {
  const dia = hoje()
  return (
    <div className="rolar"><table>
      <thead><tr><th>Desde</th><th className="n">Renda</th><th className="n">Coeficiente</th><th>Carta</th><th>Notas</th><th /></tr></thead>
      <tbody>{c.rendas.map((r, i) => {
        const ant = c.rendas[i - 1]
        const certo = ant && r.coeficiente ? aplicar(ant.valor, r.coeficiente, modo) : null
        const dif = certo === null ? 0 : Math.round((r.valor - certo) * 100)
        return (
          <tr key={r.id}>
            <td>{dataCurta(r.inicio)} {r.inicio > dia && <span className="et">Futura</span>}</td>
            <td className="n">{euros(r.valor)}{Math.abs(dif) > 1 && <div><span className="et av">Pela conta: {euros(certo!)}</span></div>}</td>
            <td className="n">{r.coeficiente ? coefTexto(r.coeficiente) : ''}</td>
            <td>{r.data_carta && <>{dataCurta(r.data_carta)}<div className="suave peq">{r.registo}</div></>}</td>
            <td className="notas peq">{r.nota}</td>
            <td><Formulario acao={apagarRenda} botao="Apagar" classe="mau" mini confirmar={`Apagar a renda de € ${euros(r.valor)}, em vigor desde ${dataCurta(r.inicio)}? Não dá para desfazer.`}><input type="hidden" name="id" value={r.id} /></Formulario></td>
          </tr>)
      }).reverse()}</tbody>
    </table></div>
  )
}

function Dado({ nome, children }: { nome: string; children: React.ReactNode }) {
  return <div><dt>{nome}</dt><dd>{children || '—'}</dd></div>
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ editar?: string; guardado?: string }> }

export default async function Fracao({ params, searchParams }: Props) {
  const [{ id }, { editar, guardado }, { linhas }, d] = await Promise.all([params, searchParams, lerResumo(), lerDefinicoes()])
  const linha = linhas.find(x => String(x.u.id) === id)
  if (!linha) notFound()
  const { u, c, atual, prox } = linha
  const modo = d.arredondamento as Arredondamento
  const antigos = u.contratos.filter(x => x !== c)
  const listas = <>
    <datalist id="tratamentos"><option value="Ex.mo Senhor" /><option value="Ex.ma Senhora" /><option value="Ex.mos Senhores" /></datalist>
    <datalist id="saudacoes"><option value="Exmo. Senhor," /><option value="Exma. Senhora," /><option value="Exmos. Senhores," /></datalist>
  </>

  if (editar) return (
    <>
      {listas}
      <p><Link href={`/fracao/${u.id}`}>← Voltar sem guardar</Link></p>
      <div className="cab"><h1>Editar {u.nome}</h1></div>
      <Formulario acao={guardarFracao} botao="Guardar alterações">
        <input type="hidden" name="id" value={u.id} />
        {c && <div className="cartao"><h2>Inquilino</h2>
          <input type="hidden" name="contrato_id" value={c.id} />
          <div className="grelha">
            <CamposInquilino c={c} />
            <label>Início do contrato<input type="date" name="inicio" defaultValue={c.inicio ?? ''} /></label>
            <label>Data de renegociação<input type="date" name="renegociacao" defaultValue={c.renegociacao ?? ''} /></label>
            <label>Fim do contrato (se saiu)<input type="date" name="fim" defaultValue={c.fim ?? ''} /></label>
            <label className="larga">Observações<textarea name="notas" rows={3} defaultValue={c.notas} /></label>
          </div></div>}
        <div className="cartao"><h2>Fração</h2>
          <div className="grelha">
            <label>Nome<input name="nome" defaultValue={u.nome} required /></label>
            <label>Letra da fração<input name="letra" defaultValue={u.letra} maxLength={3} /></label>
            <label>Código<input name="codigo" defaultValue={u.codigo} /></label>
            <label className="larga">Notas da fração<textarea name="notas_unidade" rows={3} defaultValue={u.notas} /></label>
          </div></div>
      </Formulario>
    </>
  )

  return (
    <>
      {listas}
      <p><Link href="/">← Prédio</Link></p>
      <div className="cab">
        <div><h1>{u.nome}</h1><span className="suave">Fração {u.letra} · {u.codigo}</span></div>
        <Link className="botao" href={`/fracao/${u.id}?editar=1`}>Editar</Link>
      </div>
      {guardado && <div className="caixa ok" role="status">Alterações guardadas.</div>}

      {c ? <>
        <div className="cartao"><h2>{c.inquilino}</h2>
          <dl className="dados">
            <Dado nome="Renda atual">{atual && <b>€ {euros(atual.valor)}</b>}</Dado>
            <Dado nome="Próximo aumento">{prox && <>€ {euros(prox.valor)} em {dataCurta(prox.inicio)}{' '}
              <Link className="peq" href={`/aumentos?ano=${prox.inicio.slice(0, 4)}`}>{prox.tipo === 'enviado' ? 'Carta enviada' : 'Tratar da carta'}</Link></>}</Dado>
            <Dado nome="Início do contrato">{c.inicio && dataCurta(c.inicio)}</Dado>
            <Dado nome="Renegociação">{c.renegociacao && dataCurta(c.renegociacao)}</Dado>
            {c.fim && <Dado nome="Fim do contrato">{dataCurta(c.fim)}</Dado>}
            <Dado nome="Morada para a carta"><span className="notas">{c.morada}</span></Dado>
            {c.notas && <div className="larga"><dt>Observações</dt><dd className="notas">{c.notas}</dd></div>}
          </dl>
        </div>
        <div className="cartao"><h2>Histórico de rendas</h2>
          <Historico c={c} modo={modo} />
          <details style={{ marginTop: 16 }}><summary>Acrescentar renda à mão</summary>
            <Formulario key={c.rendas.length} acao={novaRenda} botao="Acrescentar">
              <input type="hidden" name="contrato_id" value={c.id} />
              <div className="grelha">
                <label>Em vigor desde<input type="date" name="inicio" required /></label>
                <label>Renda (€)<input name="valor" inputMode="decimal" required /></label>
                <label>Coeficiente (opcional)<input name="coeficiente" inputMode="decimal" placeholder="1,0256" /></label>
                <label>Nota<input name="nota" /></label>
              </div>
            </Formulario>
          </details>
        </div>
      </> : <div className="caixa">Esta fração está vaga.</div>}

      {u.notas && <div className="cartao"><h2>Notas da fração</h2><p className="notas">{u.notas}</p></div>}

      <div className="cartao"><details open={!c}><summary>Novo inquilino</summary>
        {c && !c.fim && <p className="suave">Primeiro carrega em Editar e preenche o fim do contrato atual. O histórico fica guardado.</p>}
        <Formulario key={u.contratos.length} acao={novoContrato} botao="Registar inquilino">
          <input type="hidden" name="unidade_id" value={u.id} />
          <div className="grelha">
            <CamposInquilino />
            <label>Início do contrato<input type="date" name="inicio" required /></label>
            <label>Renda inicial (€)<input name="valor" inputMode="decimal" required /></label>
          </div>
        </Formulario>
      </details></div>

      {antigos.map(a => (
        <div className="cartao" key={a.id}><h2>{a.inquilino} <span className="suave">({dataCurta(a.inicio)} a {dataCurta(a.fim)})</span></h2>
          <Historico c={a} modo={modo} /></div>
      ))}
    </>
  )
}
