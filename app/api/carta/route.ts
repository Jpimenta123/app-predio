import { cartasWord } from '@/lib/carta'
import { exigirSessao } from '@/lib/entrada'
import { cartasPedidas } from '@/lib/lote'

export async function GET(req: Request) {
  await exigirSessao()
  const p = new URL(req.url).searchParams
  const cartas = await cartasPedidas(p)
  if (!cartas.length) return new Response('Nenhuma carta para gerar.', { status: 400 })
  const nome = cartas.length === 1 ? `Carta renda ${p.get('ano')} ${cartas[0].nome}.docx` : `Cartas rendas ${p.get('ano')}.docx`
  return new Response(new Uint8Array(await cartasWord(cartas.map(c => c.carta))), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(nome)}`,
      'Cache-Control': 'no-store',
    },
  })
}
