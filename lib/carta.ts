import { AlignmentType, BorderStyle, Document, Packer, PageBreak, Paragraph, TextRun } from 'docx'
import {
  coefTexto, dataExtenso, diaMes, euros, eurosExtenso, mesAno,
  type Aumento, type Coeficiente, type Contrato, type Unidade,
} from './rendas.ts'

export type Definicoes = {
  senhorio: string; senhorio_morada: string; local: string; predio: string; arredondamento: string
}
/** Um parágrafo é uma lista de troços; `n` é negrito. */
export type Troco = { t: string; n?: boolean }
export type Carta = {
  remetente: string[]; destinatario: string[]; assunto: string; registo: string
  saudacao: string; corpo: Troco[][]; despedida: string; localData: string; assinatura: string
}

const linhas = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean)

export function escreverCarta(
  d: Definicoes, u: Unidade, c: Contrato, a: Exclude<Aumento, { tipo: 'nao' }>, k: Coeficiente, data: string,
): Carta {
  const valor = (v: number) => ({ t: `€ ${euros(v)} (${eurosExtenso(v)})`, n: true })
  return {
    remetente: [d.senhorio, ...linhas(d.senhorio_morada)],
    destinatario: [c.tratamento, c.inquilino, ...linhas(c.morada)],
    assunto: 'ASSUNTO: ATUALIZAÇÃO DA RENDA',
    registo: 'Carta Registada com Aviso de Receção',
    saudacao: c.saudacao,
    corpo: [
      [
        { t: `Na qualidade de senhorio da fração autónoma designada pela letra «${u.letra}», integrada no prédio urbano sito na ${d.predio}, de que V. Ex.ª é arrendatário, venho, pela presente, comunicar a V. Ex.ª, nos termos do disposto no artigo 1077.º do Código Civil, a atualização da renda atualmente em vigor, no valor de ` },
        valor(a.base.valor),
        { t: `, fixada em ${dataExtenso(a.base.inicio)}.` },
      ],
      [{ t: `A atualização resulta da aplicação do coeficiente de ${coefTexto(a.coeficiente)}, nos termos do Aviso n.º ${k.aviso}, de ${diaMes(k.data_aviso!)}, publicado no Diário da República, 2.ª série, n.º ${k.dr_numero}, de ${dataExtenso(k.data_dr!)}.` }],
      [
        { t: 'Assim, a renda mensal passará a ser de ' },
        valor(a.valor),
        { t: `, com efeitos a partir do mês de ${mesAno(a.inicio)}, inclusive.` },
      ],
      [
        { t: `Em consequência, a renda respeitante ao mês de ${mesAno(a.inicio)}, ` },
        { t: `a pagar em ${mesAno(a.inicio, -1)}`, n: true },
        { t: ', bem como as rendas dos meses subsequentes, até eventual atualização posterior, será do novo valor acima indicado.' },
      ],
    ],
    despedida: 'Com os melhores cumprimentos,',
    localData: `${d.local}, ${dataExtenso(data)}`,
    assinatura: 'O Senhorio,',
  }
}

/** O que falta preencher para a carta poder sair. */
export function faltaNaCarta(u: Unidade, c: Contrato, k: Coeficiente | undefined): string[] {
  const f: string[] = []
  if (!u.letra) f.push('letra da fração')
  if (!c.morada.trim()) f.push('morada do inquilino')
  if (!k?.aviso || !k.data_aviso || !k.dr_numero || !k.data_dr) f.push('dados do Aviso no Diário da República')
  return f
}

export async function cartasWord(cartas: Carta[]) {
  const J = AlignmentType.JUSTIFIED
  const p = (t: string, o = {}) => new Paragraph({ children: [new TextRun(t)], ...o })
  const filhos = cartas.flatMap((c, i) => [
    ...c.remetente.map((l, n) => new Paragraph({
      spacing: { after: 0 },
      children: [...(i > 0 && n === 0 ? [new PageBreak()] : []), new TextRun(l)],
    })),
    p(''),
    ...c.destinatario.map(l => p(l, { spacing: { after: 0 }, indent: { left: 4956 } })),
    p(''), p(''),
    new Paragraph({ alignment: J, children: [new TextRun({ text: c.assunto, bold: true })] }),
    new Paragraph({ alignment: J, children: [new TextRun({ text: c.registo, bold: true })] }),
    p(c.saudacao, { alignment: J }),
    ...c.corpo.map(tr => new Paragraph({ alignment: J, children: tr.map(x => new TextRun({ text: x.t, bold: x.n })) })),
    p(c.despedida, { alignment: J }),
    p(c.localData, { alignment: J }),
    p(c.assinatura, { alignment: J }),
    p('', { spacing: { before: 480 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'A0A0A0', space: 1 } } }),
  ])
  return Packer.toBuffer(new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22, language: { value: 'pt-PT' } }, paragraph: { spacing: { after: 160, line: 259 } } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1417, right: 1701, bottom: 1417, left: 1701 } } }, children: filhos }],
  }))
}
