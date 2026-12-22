'use client'
import { startTransition, useActionState } from 'react'

export type Estado = { erro?: string; ok?: string } | null
type Acao = (e: Estado, f: FormData) => Promise<Estado>

export function Formulario({ acao, botao, children, classe, confirmar, mini }: {
  acao: Acao; botao: string; children?: React.ReactNode; classe?: string; confirmar?: string; mini?: boolean
}) {
  const [estado, enviar, aEnviar] = useActionState(acao, null)
  return (
    // onSubmit em vez de action: o React limparia os campos quando há um erro.
    <form onSubmit={e => {
      e.preventDefault()
      if (confirmar && !window.confirm(confirmar)) return
      const f = new FormData(e.currentTarget)
      startTransition(() => enviar(f))
    }}>
      {children}
      <button className={`${classe ?? ''} ${mini ? 'mini' : ''}`} disabled={aEnviar}>{aEnviar ? 'Um momento…' : botao}</button>
      <div aria-live="polite">
        {estado?.erro && <div className="caixa er" style={{ margin: '12px 0 0' }}>{estado.erro}</div>}
        {estado?.ok && <div className="caixa ok" style={{ margin: '12px 0 0' }}>{estado.ok}</div>}
      </div>
    </form>
  )
}

export function Imprimir() {
  return <button className="sec" onClick={() => window.print()}>Imprimir ou guardar PDF</button>
}
