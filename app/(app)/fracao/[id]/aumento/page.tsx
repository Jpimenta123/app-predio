import Link from 'next/link'
import { notFound } from 'next/navigation'
import { apagarRenda, marcarEnviada } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { faltaNaCarta } from '@/lib/carta'
import { anoDosAumentos, COR, coefTexto, dataCurta, euros, percentagem, porConfirmar } from '@/lib/rendas'
import { lerResumo } from '@/lib/resumo'
import { ComecouAPagar } from '../../../pagamento'

function Passo({ n, nome, estado, children }: { n: number; nome: string; estado: 'feito' | 'agora' | 'depois'; children?: React.ReactNode }) {
  return <li className={estado}><b><span className="so-leitor">{estado === 'feito' ? 'Feito: ' : ''}</span>{n}. {nome}</b><div>{children}</div></li>
}

/** O aumento em curso, do coeficiente ao pagamento. Só mostra a ação do passo em que se está. */
export default async function Aumento({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { linhas, ks, dia }] = await Promise.all([params, lerResumo()])
  const l = linhas.find(x => String(x.u.id) === id)
  if (!l) notFound()
  const { u, c, prox: a, sit, motivo } = l
  const voltar = <p><Link href={`/fracao/${u.id}`}>← {u.nome}</Link></p>
  if (!c || !a) return (
    <>{voltar}<div className="cab"><h1>Próximo aumento</h1></div>
      <p className="suave">{c ? motivo : 'Esta fração está vaga'}. {motivo.startsWith('Falta o coeficiente') && <Link href={`/aumentos?ano=${motivo.match(/\d{4}/)?.[0] ?? anoDosAumentos(dia)}`}>Preencher coeficiente</Link>}</p></>
  )
  const ano = Number(a.inicio.slice(0, 4)), k = ks.find(x => x.ano === ano), falta = faltaNaCarta(u, c, k), r = a.renda
  const etiqueta = sit.texto && <span className={`et ${COR[sit.cor]}`}>{sit.texto}</span>
  const carta = `/cartas?ano=${ano}&c=${c.id}&de=${u.id}`

  return (
    <>
      {voltar}
      <div className="cab"><div><h1>Aumento de {ano}</h1><span className="suave">{c.inquilino}</span></div>{etiqueta}</div>
      <p className="mudanca">€ {euros(a.base.valor)} <span aria-label="passa a">→</span> <b>€ {euros(a.valor)}</b> <span className="suave">a partir de {dataCurta(a.inicio)}</span></p>
      <ol className="passos">
        <Passo n={1} nome="Coeficiente" estado="feito">{coefTexto(a.coeficiente)} ({percentagem(a.coeficiente)})</Passo>
        {r ? <Passo n={2} nome="Carta" estado="feito">
          {r.data_carta ? <>Enviada em {dataCurta(r.data_carta)}{r.registo && <span className="suave">, registo {r.registo}</span>}
            <div className="acoes centro cima-2">{!falta.length && <Link className="botao sec mini" href={carta}>Ver carta</Link>}
              <Formulario acao={apagarRenda} botao="Anular envio" classe="mau" mini confirmar={`Anular o registo de envio de ${u.nome}? A nova renda deixa de entrar em vigor.`}><input type="hidden" name="id" value={r.id} /></Formulario></div></>
            : 'Renda registada à mão, sem carta'}</Passo>
          : <Passo n={2} nome="Carta" estado="agora">
            <p>Tem de chegar ao inquilino até <b>{dataCurta(a.limite)}</b>.{a.inicio !== a.habitual && ` O aumento seria a ${dataCurta(a.habitual)}, mas a carta já não chega a tempo. Se já a enviaste, regista a data verdadeira.`}</p>
            {falta.length ? <p><span className="et av">Falta: {falta.join(', ')}</span>{' '}
              {falta.includes('letra da fração') || falta.includes('morada do inquilino') ? <Link href={`/fracao/${u.id}?editar=1`}>Preencher</Link> : <Link href={`/aumentos?ano=${ano}`}>Preencher</Link>}</p>
              : <>
                <form className="acoes" action="/cartas" method="get">
                  <input type="hidden" name="ano" value={ano} /><input type="hidden" name="c" value={c.id} /><input type="hidden" name="de" value={u.id} />
                  <label>Data da carta<input type="date" name="data" defaultValue={dia} required /></label><button className="sec">Ver e descarregar</button>
                </form>
                <details className="abre cima-3"><summary>Já enviei a carta</summary>
                  <Formulario acao={marcarEnviada} botao="Confirmar envio" mini>
                    <input type="hidden" name="contrato_id" value={c.id} /><input type="hidden" name="ano" value={ano} />
                    <label>Data da carta<input type="date" name="data_carta" defaultValue={dia} required /></label>
                    <label className="cima-2 baixo-2">Registo dos CTT (opcional)<input name="registo" /></label>
                  </Formulario></details></>}
          </Passo>}
        <Passo n={3} nome="Pagamento" estado={r ? 'agora' : 'depois'}>
          {!r ? <span className="suave">Depois de enviares a carta, confirmas aqui quando o inquilino pagar o novo valor.</span>
            : porConfirmar(r) ? <><p>Ainda não está confirmado que paga € {euros(r.valor)}.</p><ComecouAPagar r={r} /></>
              : <span className="suave">Conta a partir de {dataCurta(r.inicio)}.</span>}
        </Passo>
      </ol>
    </>
  )
}
