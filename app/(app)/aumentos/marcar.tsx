'use client'
import { startTransition, useActionState } from 'react'
import { marcarVarias } from '@/app/acoes'

/** Usa as frações e a data já escolhidas no formulário das cartas. */
export function MarcarEnviadas({ formulario, desligado }: { formulario: string; desligado: boolean }) {
  const [estado, enviar, aEnviar] = useActionState(marcarVarias, null)
  return (
    <>
      <button type="button" className="sec" disabled={desligado || aEnviar} onClick={() => {
        const form = document.getElementById(formulario) as HTMLFormElement
        if (!form.reportValidity()) return
        const f = new FormData(form), n = f.getAll('c').length
        if (n && !window.confirm(`Marcar ${n === 1 ? '1 carta' : `${n} cartas`} como ${n === 1 ? 'enviada' : 'enviadas'} em ${String(f.get('data')).split('-').reverse().join('/')}?`)) return
        startTransition(() => enviar(f))
      }}>{aEnviar ? 'Um momento…' : 'Marcar como enviadas'}</button>
      <div className="resposta" aria-live="polite">{estado?.erro && <div className="caixa er">{estado.erro}</div>}{estado?.ok && <div className="caixa ok">{estado.ok}</div>}</div>
    </>
  )
}
