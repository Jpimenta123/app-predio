import Link from 'next/link'
import { apagarImposto, editarImposto, pagarImposto } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDespesas, lerImpostos } from '@/lib/bd'
import { MAX_ANEXO } from '@/lib/despesas'
import { situacaoImposto, TIPOS_IMPOSTO } from '@/lib/impostos'
import { COR, dataCurta, diaCurto, euros, hoje } from '@/lib/rendas'
import { Acontecimento } from '../acontecimento'
import { anosDasContas, CabecalhoContas } from '../contas/cabecalho'
import { NovoImposto } from './novo'

const soma = (v: number[]) => v.reduce((s, x) => s + Math.round(x * 100), 0) / 100

export default async function Impostos({ searchParams }: { searchParams: Promise<{ ano?: string; editar?: string; i?: string }> }) {
  const [{ ano: pedido, editar, i: aberto }, todos, despesas] = await Promise.all([searchParams, lerImpostos(), lerDespesas()])
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const { ano, anos } = anosDasContas(pedido, atual, despesas, todos)
  const doAno = (a: number) => todos.filter(i => i.prazo.startsWith(`${a}-`))
  // Do mais recente para o mais antigo, como nas despesas e no histórico das frações.
  const linhas = doAno(ano).toReversed()
  const falta = soma(linhas.filter(i => !i.pago_em && i.valor > 0).map(i => i.valor))

  return (
    <>
      <CabecalhoContas seccao="/impostos" ano={ano} anos={anos} valor={a => `€ ${euros(soma(doAno(a).map(i => i.valor)))}`}
        nota={linhas.length ? (falta > 0 ? `Falta pagar € ${euros(falta)}` : 'Tudo pago') : undefined} />

      <section className="parte"><h2>Impostos a pagar em {ano}</h2>
        <NovoImposto key={ano} ano={ano} />
        {linhas.length ? <ul className="crono">{linhas.map(i => {
          const sit = situacaoImposto(i, dia), voltar = `/impostos?ano=${ano}`
          return <Acontecimento key={i.id} id={`i${i.id}`} data={i.prazo} quando={diaCurto(i.prazo)} ponto={sit.cor} aberto={String(i.id) === aberto}
            titulo={i.tipo === 'Outro' && i.descricao ? i.descricao : `${i.tipo} de ${i.ano}`}
            lado={<><span className={`et ${COR[sit.cor]}`}>{sit.texto}</span><b>€ {euros(i.valor)}</b></>}
            detalhes={<><div>{i.valor < 0 ? 'Data prevista:' : 'Pagar até'} {dataCurta(i.prazo)}. Relativo a {i.ano}.</div>
              {i.pago_em && <div>{sit.texto} em {dataCurta(i.pago_em)}.</div>}
              {i.descricao && i.tipo !== 'Outro' && <div>{i.descricao}</div>}
              {!i.pago_em && <div className="pagar"><Formulario acao={pagarImposto} botao={i.valor < 0 ? 'Já recebi' : 'Já paguei'} mini><input type="hidden" name="id" value={i.id} />
                <label>{i.valor < 0 ? 'Recebido em' : 'Pago em'}<input type="date" name="pago_em" defaultValue={dia} max={dia} required /></label></Formulario></div>}</>}
            botoes={<>{i.ficheiro && <a className="botao sec mini" href={`/api/anexo/${i.anexo}`} target="_blank" rel="noopener">Ver anexo</a>}
              <Link className="botao sec mini" scroll={false} href={`${voltar}&editar=${i.id}`}>Editar</Link>
              <Formulario acao={apagarImposto} botao="Apagar" classe="mau" mini confirmar={`Apagar ${i.tipo} de ${i.ano}, de € ${euros(i.valor)}? Não dá para desfazer.`}><input type="hidden" name="id" value={i.id} /></Formulario></>}
            edicao={String(i.id) === editar && <>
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
              <p className="cima-3"><Link scroll={false} href={voltar}>Cancelar</Link></p></>} />
        })}</ul> : <p className="suave cima-4">Ainda não há impostos a pagar em {ano}.</p>}
      </section>

      <details className="dobra"><summary>Prazos habituais</summary>
        <dl className="porandar">
          <div><dt>IMI até € 100</dt><dd>maio</dd></div>
          <div><dt>IMI de € 100 a € 500</dt><dd>maio e novembro</dd></div>
          <div><dt>IMI acima de € 500</dt><dd>maio, agosto e novembro</dd></div>
          <div><dt>Entregar o IRS</dt><dd>1 de abril a 30 de junho</dd></div>
          <div><dt>Pagar o IRS</dt><dd>até 31 de agosto</dd></div>
          <div><dt>AIMI</dt><dd>setembro</dd></div>
        </dl>
        <p className="suave peq cima-4">A data certa é sempre a da nota de cobrança das Finanças, que pode mudar por causa de fins de semana.</p></details>
    </>
  )
}
