/** Uma linha de uma linha do tempo (`.crono`): curta e, ao abrir, com os detalhes e os botões. Com `edicao`, mostra o formulário em vez dos detalhes. */
export function Acontecimento({ id, data, quando, ponto, titulo, lado, detalhes, botoes, aberto, edicao }: {
  id?: string; data: string; quando: string; ponto: string; titulo: string; lado?: React.ReactNode
  detalhes?: React.ReactNode; botoes?: React.ReactNode; aberto?: boolean; edicao?: React.ReactNode
}) {
  return (
    <li id={id}><details key={edicao ? 'edicao' : 'detalhes'} open={aberto || !!edicao}>
      <summary><time dateTime={data}>{quando}</time><i className={`ponto ${ponto}`} aria-hidden="true" /><span className="resumo"><b>{titulo}</b>{lado && <span className="lado">{lado}</span>}</span></summary>
      {edicao ? <div className="edicao">{edicao}</div>
        : <div className="detalhes"><div>{detalhes}</div>{botoes && <div className="acoes centro">{botoes}</div>}</div>}
    </details></li>
  )
}
