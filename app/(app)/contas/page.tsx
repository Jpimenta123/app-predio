import { anosDasContas, CabecalhoContas, PRIMEIRO_ANO } from './cabecalho'
import { balanco } from '@/lib/balanco'
import { lerDespesas, lerImpostos, lerUnidades } from '@/lib/bd'
import { euros, hoje, MESES } from '@/lib/rendas'

export default async function Contas({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const [{ ano: pedido }, unidades, despesas, impostos] = await Promise.all([searchParams, lerUnidades(), lerDespesas(), lerImpostos()])
  const dia = hoje(), atual = Number(dia.slice(0, 4))
  const { ano, anos } = anosDasContas(pedido, atual, despesas, impostos)
  const contas = balanco(unidades, despesas, impostos, dia).filter(b => b.ano >= PRIMEIRO_ANO)
  const b = contas.find(x => x.ano === ano)
  const mes = ano === atual ? Number(dia.slice(5, 7)) : 12

  return (
    <>
      <CabecalhoContas seccao="/contas" ano={ano} anos={anos}
        valor={a => { const x = contas.find(c => c.ano === a); return x ? `€ ${euros(x.saldo)}` : '—' }} />
      {b ? <div className="cartao contas">
        <dl>
          <div><dt>Total das rendas<span>Todas as frações, {mes === 1 ? 'em janeiro' : `de janeiro a ${MESES[mes - 1]}`}</span></dt><dd>{euros(b.rendas)}</dd></div>
          <div><dt>Despesas do prédio<span>Obras, reparações e outras faturas de {ano}</span></dt><dd>{euros(-b.despesas)}</dd></div>
          <div><dt>Impostos já pagos<span>IMI, IRS e outros, pagos em {ano}</span></dt><dd>{euros(-b.impostos)}</dd></div>
          <div className="saldo"><dt>{b.saldo < 0 ? 'Prejuízo' : 'Lucro'} de {ano}{ano === atual && ' até hoje'}<span>Rendas menos despesas e impostos</span></dt><dd className={b.saldo < 0 ? 'neg' : ''}>€ {euros(b.saldo)}</dd></div>
        </dl>
        {b.porPagar > 0 && <p>Ainda falta pagar € {euros(b.porPagar)} de impostos.</p>}
        {b.incompletas > 0 && <p>Incompleto: faltam rendas de {b.incompletas === 1 ? '1 fração' : `${b.incompletas} frações`}.</p>}
        <p>Estimativa com a renda em vigor em cada mês. Não inclui inquilinos antigos que não estejam no site.</p>
      </div> : <div className="cartao"><p className="suave cima-0">{
        ano > atual ? `O ano de ${ano} ainda não começou. O resumo aparece aqui em janeiro${ano > atual + 1 ? ` de ${ano}` : ''}.`
          : ano < PRIMEIRO_ANO ? `O resumo só existe a partir de ${PRIMEIRO_ANO}. As despesas e os impostos de ${ano} estão nas outras secções.`
            : `Não há contas de ${ano}.`}</p></div>}
    </>
  )
}
