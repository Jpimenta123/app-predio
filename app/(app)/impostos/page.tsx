import Link from 'next/link'
import { apagarImposto, editarImposto, pagarImposto } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDespesas, lerImpostos, lerUnidades } from '@/lib/bd'
import { MAX_ANEXO } from '@/lib/despesas'
import { rendasDoAno, situacaoImposto, TIPOS_IMPOSTO } from '@/lib/impostos'
import { dataCurta, euros, hoje } from '@/lib/rendas'
import { NovoImposto } from './novo'

const soma = (v: number[]) => v.reduce((s, x) => s + Math.round(x * 100), 0) / 100

export default async function Impostos({ searchParams }: { searchParams: Promise<{ ano?: string; editar?: string }> }) {
  const [{ ano: pedido, editar }, todos, despesas, us] = await Promise.all([searchParams, lerImpostos(), lerDespesas(), lerUnidades()])
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const ano = /^20\d{2}$/.test(pedido ?? '') ? Number(pedido) : atual
  const doAno = (a: number) => todos.filter(i => i.prazo.startsWith(`${a}-`))
  const anos = [...new Set([atual + 1, atual, atual - 1, ano, ...todos.map(i => Number(i.prazo.slice(0, 4)))])].sort((a, b) => b - a)
  const linhas = doAno(ano)
  const falta = soma(linhas.filter(i => !i.pago_em && i.valor > 0).map(i => i.valor))

  // O IRS entregue num ano é sobre o que se recebeu no ano anterior.
  const base = ano - 1
  const fracoes = us.map(u => ({ nome: u.nome, ...rendasDoAno(u, base, dia), despesas: soma(despesas.filter(d => d.onde === u.nome && d.data.startsWith(`${base}-`)).map(d => d.valor)) }))
  const nomes = new Set(us.map(u => u.nome))
  const gerais = soma(despesas.filter(d => !nomes.has(d.onde) && d.data.startsWith(`${base}-`)).map(d => d.valor))
  const pagos = soma(todos.filter(i => ['IMI', 'AIMI', 'Imposto do Selo'].includes(i.tipo) && i.pago_em?.startsWith(`${base}-`)).map(i => i.valor))

  return (
    <>
      <div className="cab"><h1>Impostos a pagar em {ano}</h1>{linhas.length > 0 && <span className="suave">{falta > 0 ? `Falta pagar € ${euros(falta)}` : 'Tudo pago'}</span>}</div>
      <nav className="anos" aria-label="Anos">{anos.map(a => (
        <Link key={a} href={`/impostos?ano=${a}`} aria-current={a === ano ? 'page' : undefined}><b>{a}</b><span>€ {euros(soma(doAno(a).map(i => i.valor)))}</span></Link>))}</nav>

      <NovoImposto key={ano} ano={ano} />

      {linhas.length ? <div className="cartao rolar"><table>
        <thead><tr><th>Imposto</th><th>Relativo a</th><th>Pagar até</th><th className="n">Valor</th><th>Situação</th><th>Anexo</th><th /></tr></thead>
        <tbody>{linhas.map(i => {
          const sit = situacaoImposto(i, dia), voltar = `/impostos?ano=${ano}`
          return String(i.id) === editar ? (
            <tr key={i.id}><td colSpan={7} className="bloco">
              <Formulario acao={editarImposto} botao="Guardar alterações">
                <input type="hidden" name="id" value={i.id} />
                <div className="grelha">
                  <label>Imposto<select name="tipo" defaultValue={i.tipo}>{TIPOS_IMPOSTO.map(t => <option key={t}>{t}</option>)}</select></label>
                  <label>Relativo ao ano<input name="ano" inputMode="numeric" defaultValue={i.ano} required /></label>
                  <label>Valor (€)<input name="valor" inputMode="decimal" defaultValue={euros(i.valor)} required /></label>
                  <label>Pagar até<input type="date" name="prazo" defaultValue={i.prazo} required /></label>
                  <label>Pago em<input type="date" name="pago_em" defaultValue={i.pago_em ?? ''} /></label>
                  <label className="larga">Descrição<input name="descricao" defaultValue={i.descricao} maxLength={200} /></label>
                  <label className="larga">{i.ficheiro ? `Trocar o anexo (${i.ficheiro})` : 'Anexo'}: PDF, JPG ou PNG até {MAX_ANEXO / 1024 / 1024} MB<input type="file" name="anexo" accept=".pdf,.jpg,.jpeg,.png" /></label>
                </div>
              </Formulario>
              <p style={{ margin: '12px 0 0' }}><Link href={voltar}>Cancelar</Link></p>
            </td></tr>
          ) : (
            <tr key={i.id} className={sit.cor}>
              <td className="titulo"><b>{i.tipo}</b>{i.descricao && <div className="suave peq">{i.descricao}</div>}</td>
              <td data-t="Relativo a">{i.ano}</td>
              <td data-t="Pagar até">{dataCurta(i.prazo)}</td>
              <td className="n" data-t="Valor"><b>{euros(i.valor)}</b></td>
              <td className="bloco"><span className={`et ${{ verde: 'ok', amarelo: 'av', vermelho: 'er', '': '' }[sit.cor]}`}>{sit.texto}</span>
                {i.pago_em ? <div className="suave peq">{dataCurta(i.pago_em)}</div> : <div style={{ marginTop: 6 }}><details className="abre"><summary>{i.valor < 0 ? 'Já recebi' : 'Já paguei'}</summary>
                  <Formulario acao={pagarImposto} botao="Confirmar" mini><input type="hidden" name="id" value={i.id} />
                    <label style={{ marginBottom: 8 }}>Data<input type="date" name="pago_em" defaultValue={dia} max={dia} required /></label></Formulario></details></div>}</td>
              <td data-t="Anexo">{i.ficheiro ? <a href={`/api/anexo/${i.anexo}`} target="_blank" rel="noopener">Ver anexo</a> : '—'}</td>
              <td className="bloco"><div className="acoes"><Link className="botao sec mini" scroll={false} href={`${voltar}&editar=${i.id}`}>Editar</Link>
                <Formulario acao={apagarImposto} botao="Apagar" classe="mau" mini confirmar={`Apagar ${i.tipo} de ${i.ano}, de € ${euros(i.valor)}? Não dá para desfazer.`}><input type="hidden" name="id" value={i.id} /></Formulario></div></td>
            </tr>)
        })}</tbody>
        <tfoot><tr><td colSpan={3}>Total de {ano}</td><td className="n" data-t={`Total de ${ano}`}>{euros(soma(linhas.map(i => i.valor)))}</td><td /><td /><td /></tr></tfoot>
      </table></div> : <div className="cartao"><p className="suave" style={{ margin: 0 }}>Ainda não há impostos a pagar em {ano}.</p></div>}

      <div className="cartao"><h2>Prazos habituais</h2>
        <dl className="porandar">
          <div><dt>IMI até € 100</dt><dd>maio</dd></div>
          <div><dt>IMI de € 100 a € 500</dt><dd>maio e novembro</dd></div>
          <div><dt>IMI acima de € 500</dt><dd>maio, agosto e novembro</dd></div>
          <div><dt>Entregar o IRS</dt><dd>1 de abril a 30 de junho</dd></div>
          <div><dt>Pagar o IRS</dt><dd>até 31 de agosto</dd></div>
          <div><dt>AIMI</dt><dd>setembro</dd></div>
        </dl>
        <p className="suave peq" style={{ margin: '14px 0 0' }}>A data certa é sempre a da nota de cobrança das Finanças, que pode mudar por causa de fins de semana.</p></div>

      <div className="cartao"><h2>Rendas e despesas de {base}, para o IRS a entregar em {ano}</h2>
        <p className="suave">{base === atual ? `Conta até hoje, porque ${base} ainda não acabou. ` : ''}Estimativa feita com a renda em vigor em cada mês. Confirma com os recibos e com o que entrou no banco.</p>
        <div className="rolar"><table>
          <thead><tr><th>Fração</th><th className="n">Meses com renda</th><th className="n">Rendas</th><th className="n">Despesas da fração</th></tr></thead>
          <tbody>{fracoes.map(f => <tr key={f.nome}><td className="titulo">{f.nome}</td><td className="n" data-t="Meses com renda">{f.meses}</td><td className="n" data-t="Rendas">{euros(f.total)}</td><td className="n" data-t="Despesas">{f.despesas ? euros(f.despesas) : '—'}</td></tr>)}</tbody>
          <tfoot><tr><td colSpan={2}>Total</td><td className="n" data-t="Rendas">{euros(soma(fracoes.map(f => f.total)))}</td><td className="n" data-t="Despesas">{euros(soma(fracoes.map(f => f.despesas)))}</td></tr></tfoot>
        </table></div>
        <dl className="porandar" style={{ marginTop: 14 }}>
          <div><dt>Despesas gerais do prédio em {base}</dt><dd>€ {euros(gerais)}</dd></div>
          <div><dt>IMI, AIMI e Selo pagos em {base}</dt><dd>€ {euros(pagos)}</dd></div>
        </dl>
        <p className="suave peq" style={{ margin: '14px 0 0' }}>Nem todas as despesas contam para o IRS. Confirma com um contabilista ou com as Finanças.</p></div>
    </>
  )
}
