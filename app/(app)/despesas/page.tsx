import Link from 'next/link'
import { apagarDespesa, editarDespesa } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDespesas, lerImpostos, lerUnidades } from '@/lib/bd'
import { MAX_ANEXO, PREDIO } from '@/lib/despesas'
import { lugar } from '@/lib/planta'
import { dataCurta, diaCurto, euros, hoje } from '@/lib/rendas'
import { Acontecimento } from '../acontecimento'
import { anosDasContas, CabecalhoContas } from '../contas/cabecalho'
import { Novas } from './novas'

export default async function Despesas({ searchParams }: { searchParams: Promise<{ ano?: string; editar?: string }> }) {
  const [{ ano: pedido, editar }, todas, us, impostos] = await Promise.all([searchParams, lerDespesas(), lerUnidades(), lerImpostos()])
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const { ano, anos } = anosDasContas(pedido, atual, todas, impostos)
  const soma = (ds: typeof todas) => ds.reduce((s, d) => s + Math.round(d.valor * 100), 0) / 100
  const doAno = (a: number) => todas.filter(d => d.data.startsWith(`${a}-`))
  const linhas = doAno(ano)
  const andares = us.flatMap(u => { const l = lugar(u.nome); return l.zona === 'andar' ? [l.andar] : [] })
  const lugares = [PREDIO, ...[...new Set(andares)].sort((a, b) => b - a).map(n => `${n}º andar`), ...us.map(u => u.nome)]
  const porAndar = [...Map.groupBy(linhas, d => d.onde)].map(([onde, ds]) => ({ onde, total: soma(ds) })).sort((a, b) => b.total - a.total)

  return (
    <>
      <CabecalhoContas seccao="/despesas" ano={ano} anos={anos} valor={a => `€ ${euros(soma(doAno(a)))}`} />

      <section className="parte"><h2>Despesas de {ano}</h2>
        <Novas lugares={lugares} dia={dia} marcas={todas.flatMap(d => d.anexo ?? [])} chaves={todas.map(d => `${d.data}|${d.valor}|${d.descricao.toLowerCase()}`)} />
        {linhas.length ? <ul className="crono">{linhas.map(d => (
          <Acontecimento key={d.id} id={`d${d.id}`} data={d.data} quando={diaCurto(d.data)} ponto="obras" titulo={d.descricao}
            lado={<><span>{d.onde}</span><b>€ {euros(d.valor)}</b></>}
            detalhes={<>{dataCurta(d.data)}, {d.onde}. {d.ficheiro ? 'Com anexo.' : 'Sem anexo.'}</>}
            botoes={<>{d.ficheiro && <a className="botao sec mini" href={`/api/anexo/${d.anexo}`} target="_blank" rel="noopener">Ver anexo</a>}
              <Link className="botao sec mini" scroll={false} href={`/despesas?ano=${ano}&editar=${d.id}`}>Editar</Link>
              <Formulario acao={apagarDespesa} botao="Apagar" classe="mau" mini confirmar={`Apagar "${d.descricao}", de € ${euros(d.valor)}? O anexo também é apagado e não dá para desfazer.`}><input type="hidden" name="id" value={d.id} /></Formulario></>}
            edicao={String(d.id) === editar && <>
              <Formulario acao={editarDespesa} botao="Guardar alterações">
                <input type="hidden" name="id" value={d.id} />
                <div className="grelha">
                  <label>Data<input type="date" name="data" defaultValue={d.data} required /></label>
                  <label>Descrição<input name="descricao" defaultValue={d.descricao} maxLength={200} required /></label>
                  <label>Andar<select name="onde" defaultValue={d.onde}>{[...new Set([...lugares, d.onde])].map(x => <option key={x}>{x}</option>)}</select></label>
                  <label>Valor (€)<input name="valor" inputMode="decimal" defaultValue={euros(d.valor)} required /></label>
                  <label className="larga">{d.ficheiro ? `Trocar o anexo (${d.ficheiro})` : 'Anexo'}: PDF, JPG ou PNG até {MAX_ANEXO / 1024 / 1024} MB<input type="file" name="anexo" accept=".pdf,.jpg,.jpeg,.png" /></label>
                </div>
              </Formulario>
              <p className="cima-3"><Link scroll={false} href={`/despesas?ano=${ano}`}>Cancelar</Link></p></>} />))}</ul>
          : <p className="suave cima-4">Ainda não há despesas em {ano}.</p>}
      </section>

      {porAndar.length > 1 && <details className="dobra"><summary>Total por andar em {ano}</summary>
        <dl className="porandar">{porAndar.map(x => <div key={x.onde}><dt>{x.onde}</dt><dd>€ {euros(x.total)}</dd></div>)}</dl></details>}
    </>
  )
}
