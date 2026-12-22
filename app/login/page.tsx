import { entrar } from '../acoes'
import { Formulario } from '../formulario'

export default function Login() {
  return (
    <div className="entrar">
      <div className="fachada" aria-hidden="true"><div className="telhado" />
        <div className="janelas"><i /><i className="varanda" /><i /></div></div>
      <div className="cartao">
        <h1>Gestão do prédio</h1>
        <Formulario acao={entrar} botao="Entrar">
          <label>Palavra-passe<input name="palavra" type="password" autoComplete="current-password" required autoFocus /></label>
        </Formulario>
      </div>
    </div>
  )
}
