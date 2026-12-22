'use client'
import { startTransition, useActionState, useState } from 'react'
import { guardarTexto } from './acoes'
import type { Estado } from './formulario'

const EDITAR = { morada: 'Editar morada', observacoes: 'Editar observações', nota: 'Editar nota', fracao: 'Editar notas' }

/** Texto que se edita no próprio sítio onde aparece. */
export function TextoEditavel({ campo, id, valor, nome, vazio }: {
  campo: 'morada' | 'observacoes' | 'nota' | 'fracao'; id: number; valor: string; nome: string; vazio: string
}) {
  const [aberto, abrir] = useState(false)
  const [estado, enviar, aEnviar] = useActionState(async (e: Estado, f: FormData | null) => {
    if (!f) return null
    const r = await guardarTexto(e, f)
    if (r?.ok) abrir(false)
    return r
  }, null)
  const mudar = (v: boolean) => { abrir(v); startTransition(() => enviar(null)) }

  if (!aberto) return (
    <div className="texto">{valor && <span className="notas">{valor}</span>}
      <button type="button" className="lig" onClick={() => mudar(true)}>{valor ? EDITAR[campo] : vazio}</button></div>
  )
  return (
    <form className="texto" onKeyDown={e => { if (e.key === 'Escape' && !aEnviar) mudar(false) }} onSubmit={e => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      startTransition(() => enviar(f))
    }}>
      <input type="hidden" name="campo" value={campo} /><input type="hidden" name="id" value={id} />
      <textarea name="texto" aria-label={nome} rows={Math.max(3, valor.split('\n').length + 1)} defaultValue={valor} autoFocus />
      <div className="acoes"><button className="mini" disabled={aEnviar}>{aEnviar ? 'Um momento…' : 'Guardar'}</button>
        <button type="button" className="mini sec" disabled={aEnviar} onClick={() => mudar(false)}>Cancelar</button></div>
      <div aria-live="polite">{estado?.erro && <div className="caixa er" style={{ margin: '8px 0 0' }}>{estado.erro}</div>}</div>
    </form>
  )
}
