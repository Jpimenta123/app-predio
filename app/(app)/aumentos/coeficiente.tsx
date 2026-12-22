'use client'
import { useRef, useState, useTransition } from 'react'
import { guardarCoeficiente, procurar } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { Ano } from './ano'
import type { Achado } from '@/lib/coeficiente'
import { coefTexto, type Coeficiente as K } from '@/lib/rendas'

export function Coeficiente({ ano, atual, k }: { ano: number; atual: number; k?: K }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [achados, setAchados] = useState<Achado[] | null>(null)
  const [erro, setErro] = useState(false)
  const [aProcurar, iniciar] = useTransition()
  const iguais = achados?.every(a => a.valor === achados[0].valor && a.aviso === achados[0].aviso)

  const pesquisar = () => iniciar(async () => {
    setErro(false)
    try {
      const r = await procurar(ano)
      setAchados(r)
      if (r.length && r.every(a => a.valor === r[0].valor && a.aviso === r[0].aviso)) {
        const campo = (n: string) => caixa.current!.querySelector<HTMLInputElement>(`[name=${n}]`)!
        campo('valor').value = coefTexto(r[0].valor)
        campo('aviso').value = r[0].aviso
      }
    } catch { setErro(true) }
  })

  return (
    <div ref={caixa}>
      <div style={{ marginBottom: 14 }}><Ano ano={ano} atual={atual} rotulo="Ano do coeficiente" /></div>
      <p><button className="sec" onClick={pesquisar} disabled={aProcurar}>{aProcurar ? 'A procurar…' : `Procurar o coeficiente de ${ano} na net`}</button></p>
      {erro && <div className="caixa er">A pesquisa falhou. Tenta outra vez ou escreve os valores à mão.</div>}
      {achados && (achados.length ? (
        <div className={`caixa ${iguais && achados.length > 1 ? 'ok' : ''}`}>
          {!iguais && <b>Os sites não dizem o mesmo. Confirma no Diário da República. </b>}
          {iguais && achados.length === 1 && <b>Só um site respondeu. Confirma o valor. </b>}
          {achados.map(a => <div key={a.url}>{coefTexto(a.valor)}, Aviso n.º {a.aviso} (<a href={a.url} target="_blank" rel="noreferrer">{new URL(a.url).hostname}</a>)</div>)}
          Falta confirmar o número e as datas do Diário da República e carregar em Guardar.
        </div>
      ) : <div className="caixa">Não encontrei o coeficiente de {ano}. Costuma ser publicado em setembro ou outubro do ano anterior.</div>)}
      <Formulario acao={guardarCoeficiente} botao="Guardar">
        <input type="hidden" name="ano" value={ano} />
        <div className="grelha">
          <label>Coeficiente<input name="valor" inputMode="decimal" defaultValue={k ? coefTexto(k.valor) : ''} placeholder="1,0256" required /></label>
          <label>Aviso n.º<input name="aviso" defaultValue={k?.aviso} placeholder="24199/2026/2" /></label>
          <label>Data do Aviso<input type="date" name="data_aviso" defaultValue={k?.data_aviso ?? ''} /></label>
          <label>Diário da República n.º<input name="dr_numero" defaultValue={k?.dr_numero} placeholder="191" /></label>
          <label>Data do Diário da República<input type="date" name="data_dr" defaultValue={k?.data_dr ?? ''} /></label>
        </div>
      </Formulario>
    </div>
  )
}
