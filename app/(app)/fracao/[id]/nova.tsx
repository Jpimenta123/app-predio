'use client'
import { useState } from 'react'

/** Um só botão para criar o que for: primeiro escolhe-se o que é, depois aparece o formulário. */
export function CriarNova({ opcoes }: { opcoes: { nome: string; form: React.ReactNode }[] }) {
  const [nome, escolher] = useState('')
  return (
    <details className="abre largo"><summary>Criar nova</summary>
      <fieldset className="escolha"><legend>O que queres criar?</legend>
        {opcoes.map(o => <label key={o.nome}><input type="radio" name="criar" checked={nome === o.nome} onChange={() => escolher(o.nome)} /> {o.nome}</label>)}</fieldset>
      {opcoes.map(o => o.nome === nome && <div key={o.nome} className="cima-4">{o.form}</div>)}
    </details>
  )
}
