import { q } from '@/lib/bd'
import { exigirSessao } from '@/lib/entrada'

export async function GET(_: Request, { params }: { params: Promise<{ marca: string }> }) {
  await exigirSessao()
  const [a] = await q('select nome, tipo, dados from anexos where marca=$1', [(await params).marca])
  if (!a) return new Response('Anexo não encontrado.', { status: 404 })
  return new Response(new Uint8Array(a.dados), {
    headers: { 'Content-Type': a.tipo, 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(a.nome)}`, 'Cache-Control': 'private, no-store' },
  })
}
