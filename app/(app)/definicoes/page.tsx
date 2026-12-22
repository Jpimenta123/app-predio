import { guardarDefinicoes, reporCopia } from '@/app/acoes'
import { Formulario } from '@/app/formulario'
import { lerDefinicoes } from '@/lib/bd'

export default async function Definicoes() {
  const d = await lerDefinicoes()
  return (
    <>
      <div className="cab"><h1>Definições</h1></div>
      <div className="cartao"><h2>Dados das cartas</h2>
        <Formulario key={JSON.stringify(d)} acao={guardarDefinicoes} botao="Guardar">
          <div className="grelha">
            <label>Nome do senhorio<input name="senhorio" defaultValue={d.senhorio} /></label>
            <label>Localidade (antes da data)<input name="local" defaultValue={d.local} /></label>
            <label className="larga">Morada do senhorio<textarea name="senhorio_morada" rows={3} defaultValue={d.senhorio_morada} /></label>
            <label className="larga">Morada do prédio, como aparece na carta<input name="predio" defaultValue={d.predio} /></label>
            <label className="larga">Arredondamento da nova renda
              <select name="arredondamento" defaultValue={d.arredondamento}>
                <option value="proximo">Ao cêntimo mais próximo (como no Excel)</option>
                <option value="cima">Ao cêntimo acima (art. 25.º do NRAU)</option>
              </select></label>
          </div>
        </Formulario>
      </div>
      <div className="cartao"><h2>Cópia de segurança</h2>
        <p className="suave">Guarda todos os dados num ficheiro, exceto os documentos anexados às despesas e aos impostos. Contém dados pessoais dos inquilinos, por isso guarda-o num sítio seguro.</p>
        <p><a className="botao sec" href="/api/copia">Descarregar cópia</a></p>
        <details><summary>Carregar dados de uma cópia</summary>
          <Formulario acao={reporCopia} botao="Substituir os dados" classe="mau" confirmar="Isto substitui todos os dados que estão no site pelos do ficheiro. Continuar?">
            <label style={{ marginBottom: 14 }}>Ficheiro<input type="file" name="ficheiro" accept=".json" required /></label>
          </Formulario></details>
      </div>
    </>
  )
}
