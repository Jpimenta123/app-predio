import { exportar } from '@/lib/bd'
import { exigirSessao } from '@/lib/entrada'
import { hoje } from '@/lib/rendas'

export async function GET() {
  await exigirSessao()
  return new Response(JSON.stringify(await exportar(), null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="copia-predio-${hoje()}.json"`, 'Cache-Control': 'no-store' },
  })
}
