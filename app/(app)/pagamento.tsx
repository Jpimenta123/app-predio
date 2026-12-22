import { comecouAPagar } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { hoje, MESES, somarDias, type Renda } from '@/lib/rendas'

/** Mês e ano em duas listas, porque nem todos os browsers têm um campo de mês. */
export function CampoMes({ valor, vazio }: { valor: string; vazio?: boolean }) {
  const atual = Number(hoje().slice(0, 4)), escolhido = Number(valor.slice(0, 4)) || atual
  const anos = [...new Set([escolhido, ...Array.from({ length: atual - 2016 }, (_, i) => atual - i)])].sort((a, b) => b - a)
  return (
    <div className="mes">
      <label>Mês<select name="mes" defaultValue={valor ? String(Number(valor.slice(5, 7))) : ''}>
        {vazio && <option value="">Por confirmar</option>}
        {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
      <label>Ano<select name="ano" defaultValue={escolhido}>{anos.map(a => <option key={a}>{a}</option>)}</select></label>
    </div>
  )
}

export function ComecouAPagar({ r }: { r: Renda }) {
  // A renda de um mês paga-se no mês anterior; nunca se propõe um mês que ainda não chegou.
  const anterior = somarDias(r.inicio.slice(0, 8) + '01', -1), dia = hoje()
  return (
    <details className="abre"><summary>Começou a pagar</summary>
      <Formulario acao={comecouAPagar} botao="Confirmar" mini>
        <input type="hidden" name="id" value={r.id} />
        <CampoMes valor={anterior < dia ? anterior : dia} />
      </Formulario>
    </details>
  )
}
