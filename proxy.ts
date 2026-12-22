import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, sessaoValida } from './lib/sessao'

export function proxy(req: NextRequest) {
  if (sessaoValida(req.cookies.get(COOKIE)?.value)) return NextResponse.next()
  return NextResponse.redirect(new URL('/login', req.url))
}
export const config = { matcher: ['/((?!login|_next/static|_next/image|icon.svg).*)'] }
