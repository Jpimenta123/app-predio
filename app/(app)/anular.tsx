import { anularEnvios } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { dataCurta, hoje, porConfirmar, somarDias, type Renda } from '@/lib/rendas'

/** Avisa quando há várias cartas com a mesma data, e deixa anulá-las de uma vez. */
export function AnularEnvios({ cartas }: { cartas: { nome: string; renda?: Renda }[] }) {
  // Só na semana seguinte à data da carta, enquanto pode ter sido engano.
  const desde = somarDias(hoje(), -7)
  const grupos = Map.groupBy(cartas.filter(c => c.renda && porConfirmar(c.renda) && c.renda.data_carta! >= desde), c => `${c.renda!.data_carta}|${c.renda!.inicio.slice(0, 4)}`)
  return [...grupos].filter(([, xs]) => xs.length > 1).map(([k, xs]) => {
    const [data, ano] = k.split('|')
    return (
      <div key={k} className="caixa anular"><span>{xs.length} cartas de {ano} marcadas como enviadas em {dataCurta(data)}. Foi engano?</span>
        <Formulario acao={anularEnvios} botao={`Anular as ${xs.length}`} classe="mau" mini confirmar={`Anular o envio destas ${xs.length} cartas?\n\n${xs.map(x => x.nome).join(', ')}\n\nVoltam a "Por enviar". O resto não muda.`}>
          <input type="hidden" name="ano" value={ano} /><input type="hidden" name="data_carta" value={data} /></Formulario></div>)
  })
}
