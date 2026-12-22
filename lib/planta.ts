export type Lugar = { zona: 'andar'; andar: number; lado: number } | { zona: 'rc' } | { zona: 'garagem' }

/** Descobre o sítio da fração no desenho a partir do nome ("2º Dto", "Garagem 1", "Sapataria"). */
export function lugar(nome: string): Lugar {
  const m = nome.match(/^\s*(\d+)\s*\.?[ºo°]\.?\s*(\S*)/i)
  if (m) return { zona: 'andar', andar: Number(m[1]), lado: /^esq/i.test(m[2]) ? 0 : /^(dto|dir|drt)/i.test(m[2]) ? 2 : 1 }
  return /^\s*garage/i.test(nome) ? { zona: 'garagem' } : { zona: 'rc' }
}
