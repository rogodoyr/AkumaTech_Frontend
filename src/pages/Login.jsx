import { useState } from 'react'
import { useSesion } from '../context/SesionContext'
import { validarCorreo, validarPassword } from '../utils/validaciones'

// Página de inicio de sesión
function Login({ navegar }) {
  const { iniciarSesion } = useSesion()

  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [errorCorreo, setErrorCorreo] = useState('')
  const [errorPassword, setErrorPassword] = useState('')

  async function manejarSubmit(event) {
    event.preventDefault()

    // Limpiar mensajes anteriores
    setErrorCorreo('')
    setErrorPassword('')

    // Validar campos
    const errorCorreoTexto = validarCorreo(correo.trim())
    const errorPasswordTexto = validarPassword(password)

    if (errorCorreoTexto) {
      setErrorCorreo(errorCorreoTexto)
    }

    if (errorPasswordTexto) {
      setErrorPassword(errorPasswordTexto)
    }

    if (errorCorreoTexto || errorPasswordTexto) {
      return
    }

    // Intentar iniciar sesión mediante el backend
    const resultado = await iniciarSesion(
      correo.trim(),
      password,
    )

    if (resultado.ok) {
      alert(resultado.mensaje)
      navegar('inicio')
    } else {
      setErrorCorreo(resultado.mensaje)
      setErrorPassword(resultado.mensaje)
    }
  }

  return (
    <main>
      <div className="container">
        <section className="login">
          <h1>Iniciar Sesión</h1>

          <form id="login-form" onSubmit={manejarSubmit}>
            {/* CORREO */}
            <label className="form-label" htmlFor="correo">Correo:</label>
            <input
              type="email"
              className="form-control"
              id="correo"
              name="correo"
              maxLength={100}
              autoComplete="email"
              aria-describedby="error-correo"
              required
              placeholder="Ingresa tu correo"
              value={correo}
              onChange={function (event) {
                setCorreo(event.target.value)
              }}
            />
            <p id="error-correo" className="mensaje-error">{errorCorreo}</p>

            {/* CONTRASEÑA */}
            <label className="form-label" htmlFor="password">Contraseña:</label>
            <input
              type="password"
              className="form-control"
              id="password"
              name="password"
              autoComplete="current-password"
              aria-describedby="error-password"
              minLength={4}
              maxLength={10}
              required
              placeholder="Ingresa tu contraseña"
              value={password}
              onChange={function (event) {
                setPassword(event.target.value)
              }}
            />
            <p id="error-password" className="mensaje-error">
              {errorPassword}
            </p>

            <button type="submit" className="btn btn-primary w-100">
              Iniciar Sesión
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}

export default Login