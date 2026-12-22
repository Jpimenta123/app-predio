'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { guardarImposto } from '@/app/acoes'
import { lerValor } from '@/lib/despesas'
import { anoDoImposto, dividirIMI, prazoHabitual, prestacoesIMI, TIPOS_IMPOSTO } from '@/lib/impostos'
import { dataCurta, euros } from '@/lib/rendas'
import { lerFicheiros, type Anexo } from '../despesas/ler'

export function NovoImposto({ ano }: { ano: number }) {
  const router = useRouter()
  const limpo = { tipo: 'IMI', respeita: String(anoDoImposto('IMI', ano)), descricao: '', valor: '', partes: '', prazo: '', pago: '' }
  const [c, setC] = useState(limpo)
  const [anexo, setAnexo] = useState<Anexo | null>(null)
  const [aviso, setAviso] = useState<{ erro?: string; ok?: string; ano?: string }>({})
  const [ocupado, setOcupado] = useState('')
  const muda = (x: Partial<typeof c>) => { setC(v => ({ ...v, ...x })); setAviso({}) }

  const v = lerValor(c.valor), imi = c.tipo === 'IMI'
  const n = Number(c.partes) || (v > 0 ? prestacoesIMI(v) : 1)
  // Com data escrita à mão, é um pagamento só, nessa data.
  const linhas = imi && !c.prazo && v > 0 ? dividirIMI(v, n, ano) : [{ prazo: c.prazo, valor: v }]

  async function ler(f: File) {
    setOcupado('A ler…')
    try {
      const r = await lerFicheiros([f], [], () => {}), a = r.linhas[0]
      if (!a?.anexo) return setAviso({ erro: r.recusados[0] ?? a?.aviso ?? 'Escolhe um PDF ou uma fotografia.' })
      setAnexo(a.anexo)
      if (!c.valor && a.valor) { muda({ valor: a.valor }); setAviso({ ok: `Li o valor de € ${a.valor} no documento. Confirma antes de guardar.` }) }
    } finally { setOcupado('') }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setOcupado('A guardar…')
    const f = new FormData()
    f.set('tipo', c.tipo); f.set('ano', c.respeita); f.set('descricao', c.descricao); f.set('pago_em', linhas.length === 1 ? c.pago : '')
    for (const l of linhas) { f.append('valor', Number.isFinite(l.valor) ? l.valor.toFixed(2) : ''); f.append('prazo', l.prazo) }
    if (anexo) { f.set('marca', anexo.marca); f.set('anexo', new File([anexo.dados], anexo.nome)) }
    const r = await guardarImposto(null, f).catch(() => ({ erro: 'Falhou a ligação. Tenta outra vez.', ok: undefined }))
    setOcupado('')
    if (!r?.ok) return setAviso({ erro: r?.erro ?? 'Não foi possível guardar.' })
    setC({ ...limpo, tipo: c.tipo, respeita: c.respeita, prazo: c.tipo === 'IMI' ? '' : prazoHabitual(c.tipo, ano) }); setAnexo(null)
    setAviso({ ok: r.ok, ano: linhas[0].prazo.slice(0, 4) })
    router.refresh()
  }

  return (
    <form className="cartao" onSubmit={guardar}>
      <h2>Novo imposto</h2>
      <div className="grelha">
        <label>Imposto<select value={c.tipo} onChange={e => muda({ tipo: e.target.value, respeita: String(anoDoImposto(e.target.value, ano)), prazo: prazoHabitual(e.target.value, ano), pago: '' })}>{TIPOS_IMPOSTO.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Relativo ao ano<input inputMode="numeric" value={c.respeita} onChange={e => muda({ respeita: e.target.value })} required /></label>
        <label>{imi ? 'Valor total do ano (€)' : 'Valor (€)'}<input inputMode="decimal" value={c.valor} onChange={e => muda({ valor: e.target.value })} required /></label>
        {imi && !c.prazo && <label>Prestações<select value={n} onChange={e => muda({ partes: e.target.value })}>{[1, 2, 3].map(x => <option key={x} value={x}>{x === 1 ? 'Uma (maio)' : x === 2 ? 'Duas (maio e novembro)' : 'Três (maio, agosto e novembro)'}</option>)}</select></label>}
        <label>{imi ? 'Outra data de pagamento (opcional)' : 'Pagar até'}<input type="date" value={c.prazo} onChange={e => muda({ prazo: e.target.value })} required={!imi} /></label>
        {linhas.length === 1 && <label>Já pago em (opcional)<input type="date" value={c.pago} onChange={e => muda({ pago: e.target.value })} /></label>}
        <label className="larga">Descrição (opcional)<input value={c.descricao} maxLength={200} onChange={e => muda({ descricao: e.target.value })} /></label>
      </div>
      {linhas.length > 1 && <p className="suave">{linhas.map(l => `€ ${euros(l.valor)} até ${dataCurta(l.prazo)}`).join(' · ')}</p>}
      {c.tipo === 'IRS' && <p className="suave">Se for um reembolso, escreve o valor com um menos à frente, por exemplo -120,00.</p>}
      <div className="acoes" style={{ alignItems: 'center' }}>
        <button disabled={!!ocupado}>{ocupado || 'Guardar imposto'}</button>
        {anexo ? <span className="peq suave">Anexo: {anexo.nome} <button type="button" className="lig" onClick={() => setAnexo(null)}>Tirar</button></span>
          : <label className="junta" style={{ minWidth: 0 }}>Juntar nota de cobrança ou recibo<input type="file" className="so-leitor" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic" disabled={!!ocupado} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ler(f) }} /></label>}
      </div>
      <div aria-live="polite">
        {aviso.erro && <div className="caixa er" style={{ margin: '14px 0 0' }}>{aviso.erro}</div>}
        {aviso.ok && <div className="caixa ok" style={{ margin: '14px 0 0' }}>{aviso.ok} {aviso.ano && aviso.ano !== String(ano) && <Link href={`/impostos?ano=${aviso.ano}`}>Ver {aviso.ano}</Link>}</div>}
      </div>
    </form>
  )
}
