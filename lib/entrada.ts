import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, sessaoValida } from './sessao'

export async function exigirSessao() {
  if (!sessaoValida((await cookies()).get(COOKIE)?.value)) redirect('/login')
}
