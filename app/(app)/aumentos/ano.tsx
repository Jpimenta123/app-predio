'use client'
import { useRouter } from 'next/navigation'

/** Mudar o ano abre os dados desse ano, para nunca se gravar o Aviso de um ano noutro. */
export function Ano({ ano, atual, rotulo }: { ano: number; atual: number; rotulo: string }) {
  const router = useRouter()
  const anos = [...new Set([ano, ...Array.from({ length: atual + 3 - 2018 }, (_, i) => 2018 + i)])].sort((a, b) => b - a)
  return (
    <label className="ano">{rotulo}
      <select value={ano} onChange={e => router.push(`/aumentos?ano=${e.target.value}`)}>{anos.map(a => <option key={a}>{a}</option>)}</select>
    </label>
  )
}
