import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'sessao'
export const DURACAO = 60 * 60 * 24 * 30

function segredo() {
  const s = process.env.SESSION_SECRET
  if (!s || s.length < 32) throw new Error('Falta SESSION_SECRET (32 ou mais caracteres)')
  // Mudar a palavra-passe também termina as sessões abertas.
  return `${s}:${process.env.APP_PASSWORD}`
}
const igual = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
const assinar = (v: string) => createHmac('sha256', segredo()).update(v).digest('hex')

export function criarSessao() {
  const fim = String(Date.now() + DURACAO * 1000)
  return `${fim}.${assinar(fim)}`
}
export function sessaoValida(v: string | undefined) {
  const [fim, ass] = (v ?? '').split('.')
  return !!fim && !!ass && igual(ass, assinar(fim)) && Number(fim) > Date.now()
}
export function palavraCerta(p: string) {
  const certa = process.env.APP_PASSWORD
  if (!certa) throw new Error('Falta APP_PASSWORD')
  return igual(p, certa)
}
