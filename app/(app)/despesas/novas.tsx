'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { guardarDespesa } from '@/app/acoes'
import { lerValor } from '@/lib/despesas'
import { lerFicheiros, novo, type Rascunho } from './ler'

const ACEITA = '.zip,.pdf,.jpg,.jpeg,.png,.webp,.heic,.xlsx,.csv'
const chave = (r: { data: string; descricao: string; valor: number }) => `${r.data}|${r.valor}|${r.descricao.toLowerCase()}`

export function Novas({ lugares, marcas, chaves, dia }: { lugares: string[]; marcas: string[]; chaves: string[]; dia: string }) {
  const router = useRouter()
  const caixa = useRef<HTMLDetailsElement>(null)
  const escolher = useRef<HTMLInputElement>(null)
  const [linhas, setLinhas] = useState<Rascunho[]>([])
  const [recusados, setRecusados] = useState<string[]>([])
  const [estado, setEstado] = useState('')
  const [guardadas, setGuardadas] = useState<Record<string, number>>({})
  const [arrasta, setArrasta] = useState(false)
  const muda = (k: number, r: Partial<Rascunho>) => setLinhas(ls => ls.map(l => (l.k === k ? { ...l, ...r } : l)))
  const escolhidas = linhas.filter(l => l.incluir)

  async function ler(fs: File[]) {
    if (!fs.length || estado) return
    setGuardadas({}); setRecusados([]); setEstado('A abrir…')
    try {
      const r = await lerFicheiros(fs, lugares, (n, t) => setEstado(`A ler ${n + 1} de ${t}…`))
      const vistasM = new Set([...marcas, ...linhas.flatMap(l => l.anexo?.marca ?? [])]), vistasC = new Set([...chaves, ...linhas.map(l => chave({ ...l, valor: lerValor(l.valor) }))])
      const novas = r.linhas.map(l => {
        const c = chave({ ...l, valor: lerValor(l.valor) }), repetida = l.anexo ? vistasM.has(l.anexo.marca) : vistasC.has(c)
        if (l.anexo) vistasM.add(l.anexo.marca); else vistasC.add(c)
        return repetida ? { ...l, incluir: false, aviso: 'Repetida: já está nas despesas ou nesta lista.' } : l
      })
      setLinhas(ls => [...ls, ...novas]); setRecusados(r.recusados)
    } finally { setEstado('') }
  }

  async function anexar(k: number, f: File) {
    setEstado('A ler…')
    try {
      const r = await lerFicheiros([f], lugares, () => {}), a = r.linhas[0]
      if (!a?.anexo) return muda(k, { aviso: r.recusados[0] ?? a?.aviso ?? 'Escolhe um PDF ou uma fotografia.' })
      setLinhas(ls => ls.map(l => (l.k === k ? { ...l, anexo: a.anexo, aviso: marcas.includes(a.anexo!.marca) ? 'Este ficheiro já está noutra despesa.' : '', data: l.data && l.data !== dia ? l.data : a.data || l.data, valor: l.valor || a.valor, descricao: l.descricao || a.descricao } : l)))
    } finally { setEstado('') }
  }

  async function guardar() {
    let feitas = 0, falhou = false
    const anos: Record<string, number> = {}
    for (const l of escolhidas) {
      setEstado(`A guardar ${++feitas} de ${escolhidas.length}…`)
      const f = new FormData()
      f.set('data', l.data); f.set('descricao', l.descricao); f.set('onde', l.onde); f.set('valor', l.valor)
      if (l.anexo) { f.set('marca', l.anexo.marca); f.set('anexo', new File([l.anexo.dados], l.anexo.nome)) }
      const r = await guardarDespesa(null, f).catch(() => ({ erro: 'Falhou a ligação. Tenta outra vez.', ok: undefined }))
      if (r?.ok) {
        anos[l.data.slice(0, 4)] = (anos[l.data.slice(0, 4)] ?? 0) + 1
        setLinhas(ls => ls.filter(x => x.k !== l.k))
      } else { falhou = true; muda(l.k, { aviso: r?.erro ?? 'Não foi possível guardar.', certo: false }) }
    }
    setGuardadas(anos); setEstado('')
    if (!falhou) setRecusados([])
    router.refresh()
  }

  const n = Object.values(guardadas).reduce((a, b) => a + b, 0)
  return (
    <details ref={caixa} className={`abre largo ${arrasta ? 'arrasta' : ''}`} onDragOver={e => { e.preventDefault(); setArrasta(true) }} onDragLeave={() => setArrasta(false)}
      onDrop={e => { e.preventDefault(); setArrasta(false); caixa.current!.open = true; ler([...e.dataTransfer.files]) }}>
      <summary>Nova despesa</summary>
      <p className="suave">Escolhe ou arrasta para aqui faturas em PDF, fotografias, um Excel ou um ZIP com tudo. O site lê a data e o valor, e tu confirmas antes de guardar.</p>
      <div className="acoes">
        <button type="button" disabled={!!estado} onClick={() => escolher.current!.click()}>Escolher ficheiros ou ZIP</button>
        <button type="button" className="sec" disabled={!!estado} onClick={() => { setGuardadas({}); setLinhas(ls => [...ls, novo({ data: dia })]) }}>Escrever à mão</button>
        <input ref={escolher} type="file" multiple accept={ACEITA} hidden aria-label="Ficheiros de despesas" onChange={e => { const fs = [...e.target.files!]; e.target.value = ''; ler(fs) }} />
      </div>
      <div aria-live="polite">
        {estado && <p className="caixa ok cima-4">{estado}</p>}
        {n > 0 && !estado && <p className="caixa ok cima-4">{n === 1 ? 'Despesa guardada em ' : `${n} despesas guardadas: `}
          {Object.entries(guardadas).map(([a, x], i) => <span key={a}>{i > 0 && ', '}<Link href={`/despesas?ano=${a}`}>{a}</Link>{n > 1 && ` (${x})`}</span>)}.</p>}
        {recusados.length > 0 && <div className="caixa er cima-4">Não foram lidos:<ul className="recusados">{recusados.map(r => <li key={r}>{r}</li>)}</ul></div>}
      </div>
      {linhas.length > 0 && <>
        <ul className="rascunhos">{linhas.map(l => (
          <li key={l.k} className={l.incluir ? '' : 'fora'}>
            <input type="checkbox" checked={l.incluir} onChange={e => muda(l.k, { incluir: e.target.checked })} aria-label={`Guardar ${l.descricao || 'esta despesa'}`} />
            <label>Data<input type="date" value={l.data} onChange={e => muda(l.k, { data: e.target.value })} /></label>
            <label className="desc">Descrição<input value={l.descricao} maxLength={200} onChange={e => muda(l.k, { descricao: e.target.value })} /></label>
            <label>Andar<select value={l.onde} onChange={e => muda(l.k, { onde: e.target.value })}>{lugares.map(x => <option key={x}>{x}</option>)}</select></label>
            <label>Valor (€)<input inputMode="decimal" value={l.valor} onChange={e => muda(l.k, { valor: e.target.value })} /></label>
            <div className="pe">
              {l.anexo ? <span className="peq suave">Anexo: {l.anexo.nome}</span> : <label className="junta">Juntar anexo<input type="file" className="so-leitor" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic" disabled={!!estado} onChange={e => { const f = e.target.files?.[0]; if (f) anexar(l.k, f) }} /></label>}
              {l.certo && <span className="et ok">Lido do código da fatura</span>}
              {l.aviso && <span className="et av">{l.aviso}</span>}
              <button type="button" className="lig" onClick={() => setLinhas(ls => ls.filter(x => x.k !== l.k))}>Tirar da lista</button>
            </div>
          </li>))}</ul>
        <button type="button" disabled={!!estado || !escolhidas.length} onClick={guardar}>{escolhidas.length === 1 ? 'Guardar despesa' : `Guardar ${escolhidas.length} despesas`}</button>
      </>}
    </details>
  )
}
