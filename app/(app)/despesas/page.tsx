import Link from 'next/link'
import { apagarDespesa, editarDespesa } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDespesas, lerUnidades } from '@/lib/bd'
import { MAX_ANEXO, PREDIO } from '@/lib/despesas'
import { lugar } from '@/lib/planta'
import { dataCurta, euros, hoje } from '@/lib/rendas'
import { Novas } from './novas'

export default async function Despesas({ searchParams }: { searchParams: Promise<{ ano?: string; editar?: string }> }) {
  const [{ ano: pedido, editar }, todas, us] = await Promise.all([searchParams, lerDespesas(), lerUnidades()])
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const ano = /^20\d{2}$/.test(pedido ?? '') ? Number(pedido) : atual
  const soma = (ds: typeof todas) => ds.reduce((s, d) => s + Math.round(d.valor * 100), 0) / 100
  const doAno = (a: number) => todas.filter(d => d.data.startsWith(`${a}-`))
  const anos = [...new Set([atual, ano, ...todas.map(d => Number(d.data.slice(0, 4)))])].sort((a, b) => b - a)
  const linhas = doAno(ano)
  const andares = us.flatMap(u => { const l = lugar(u.nome); return l.zona === 'andar' ? [l.andar] : [] })
  const lugares = [PREDIO, ...[...new Set(andares)].sort((a, b) => b - a).map(n => `${n}º andar`), ...us.map(u => u.nome)]
  const porAndar = [...Map.groupBy(linhas, d => d.onde)].map(([onde, ds]) => ({ onde, total: soma(ds) })).sort((a, b) => b.total - a.total)

  return (
    <>
      <div className="cab"><h1>Despesas de {ano}</h1></div>
      <nav className="anos" aria-label="Anos">{anos.map(a => (
        <Link key={a} href={`/despesas?ano=${a}`} aria-current={a === ano ? 'page' : undefined}><b>{a}</b><span>€ {euros(soma(doAno(a)))}</span></Link>))}</nav>

      <Novas lugares={lugares} dia={dia} marcas={todas.flatMap(d => d.anexo ?? [])} chaves={todas.map(d => `${d.data}|${d.valor}|${d.descricao.toLowerCase()}`)} />

      {linhas.length ? <div className="cartao rolar"><table>
        <thead><tr><th>Data</th><th>Descrição</th><th>Andar</th><th className="n">Valor</th><th>Anexo</th><th /></tr></thead>
        <tbody>{linhas.map(d => String(d.id) === editar ? (
          <tr key={d.id}><td colSpan={6} className="bloco">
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
            <p style={{ margin: '12px 0 0' }}><Link href={`/despesas?ano=${ano}`}>Cancelar</Link></p>
          </td></tr>
        ) : (
          <tr key={d.id}>
            <td data-t="Data">{dataCurta(d.data)}</td>
            <td className="titulo">{d.descricao}</td>
            <td data-t="Andar">{d.onde}</td>
            <td className="n" data-t="Valor"><b>{euros(d.valor)}</b></td>
            <td data-t="Anexo">{d.ficheiro ? <a href={`/api/anexo/${d.anexo}`} target="_blank" rel="noopener">Ver anexo</a> : '—'}</td>
            <td className="bloco"><div className="acoes"><Link className="botao sec mini" scroll={false} href={`/despesas?ano=${ano}&editar=${d.id}`}>Editar</Link>
              <Formulario acao={apagarDespesa} botao="Apagar" classe="mau" mini confirmar={`Apagar "${d.descricao}", de € ${euros(d.valor)}? O anexo também é apagado e não dá para desfazer.`}><input type="hidden" name="id" value={d.id} /></Formulario></div></td>
          </tr>))}</tbody>
        <tfoot><tr><td colSpan={3}>Total de {ano}</td><td className="n" data-t={`Total de ${ano}`}>{euros(soma(linhas))}</td><td /><td /></tr></tfoot>
      </table></div> : <div className="cartao"><p className="suave" style={{ margin: 0 }}>Ainda não há despesas em {ano}.</p></div>}

      {porAndar.length > 1 && <div className="cartao"><h2>Total por andar em {ano}</h2>
        <dl className="porandar">{porAndar.map(x => <div key={x.onde}><dt>{x.onde}</dt><dd>€ {euros(x.total)}</dd></div>)}</dl></div>}
    </>
  )
}
