import { useState } from 'react'
import { useSesion } from '../context/SesionContext'
import {
  validarNombre,
  mensajeRut,
  validarCorreo,
  validarPassword,
  confirmarPassword,
  mensajeTelefono,
} from '../utils/validaciones'

// Página de registro de usuarios
function Registro({ navegar }) {
  const { registrarUsuario } = useSesion()

  const [nombre, setNombre] = useState('')
  const [rut, setRut] = useState('')
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [telefono, setTelefono] = useState('')

  const [errores, setErrores] = useState({
    nombre: '',
    rut: '',
    correo: '',
    password: '',
    confirmar: '',
    telefono: '',
  })

  async function manejarSubmit(event) {
    event.preventDefault()

    // Validar todos los campos
    const nuevosErrores = {
      nombre: validarNombre(nombre.trim()),
      rut: mensajeRut(rut.trim()),
      correo: validarCorreo(correo.trim()),
      password: validarPassword(password),
      confirmar: confirmarPassword(password, confirmar),
      telefono: mensajeTelefono(telefono.trim()),
    }

    setErrores(nuevosErrores)

    const hayErrores = Object.values(nuevosErrores).some(function (error) {
      return error !== ''
    })

    if (hayErrores) {
      return
    }

    // Registrar usuario mediante el backend
    const resultado = await registrarUsuario({
      nombre: nombre.trim(),
      rut: rut.trim(),
      correo: correo.trim(),
      password: password,
      telefono: telefono.trim(),
    })

    if (resultado.ok) {
      alert(resultado.mensaje)
      navegar('login')
    } else {
      setErrores({
        ...nuevosErrores,
        correo: resultado.mensaje,
      })
    }
  }

  return (
    <main>
      <div className="container">
        <section className="login">
          <h1>Crear Cuenta</h1>

          <form id="registro-form" onSubmit={manejarSubmit}>
            {/* NOMBRE */}
            <label className="form-label" htmlFor="nombre">Nombre completo:</label>
            <input
              type="text"
              className="form-control"
              id="nombre"
              name="nombre"
              maxLength={100}
              autoComplete="name"
              aria-describedby="error-nombre"
              required
              placeholder="Ingresa tu nombre completo"
              value={nombre}
              onChange={function (event) {
                setNombre(event.target.value)
              }}
            />
            <p id="error-nombre" className="mensaje-error">
              {errores.nombre}
            </p>

            {/* RUT */}
            <label className="form-label" htmlFor="rut">RUT:</label>
            <input
              type="text"
              className="form-control"
              id="rut"
              name="rut"
              autoComplete="off"
              aria-describedby="error-rut"
              required
              placeholder="Ejemplo: 12.345.678-9"
              value={rut}
              onChange={function (event) {
                setRut(event.target.value)
              }}
            />
            <p id="error-rut" className="mensaje-error">
              {errores.rut}
            </p>

            {/* CORREO */}
            <label className="form-label" htmlFor="correo">Correo electrónico:</label>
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
            <p id="error-correo" className="mensaje-error">
              {errores.correo}
            </p>

            {/* CONTRASEÑA */}
            <label className="form-label" htmlFor="password">Contraseña:</label>
            <input
              type="password"
              className="form-control"
              id="password"
              name="password"
              autoComplete="new-password"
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
              {errores.password}
            </p>

            {/* CONFIRMAR CONTRASEÑA */}
            <label className="form-label" htmlFor="confirmar-password">Confirmar contraseña:</label>
            <input
              type="password"
              className="form-control"
              id="confirmar-password"
              name="confirmar-password"
              autoComplete="new-password"
              aria-describedby="error-confirmar-password"
              minLength={4}
              maxLength={10}
              required
              placeholder="Confirma tu contraseña"
              value={confirmar}
              onChange={function (event) {
                setConfirmar(event.target.value)
              }}
            />
            <p id="error-confirmar-password" className="mensaje-error">
              {errores.confirmar}
            </p>

            {/* TELÉFONO */}
            <label className="form-label" htmlFor="telefono">Teléfono:</label>
            <input
              type="tel"
              className="form-control"
              id="telefono"
              name="telefono"
              autoComplete="tel"
              aria-describedby="error-telefono"
              required
              placeholder="+569 12345678"
              value={telefono}
              onChange={function (event) {
                setTelefono(event.target.value)
              }}
            />
            <p id="error-telefono" className="mensaje-error">
              {errores.telefono}
            </p>

            <button type="submit" className="btn btn-primary w-100">Crear Cuenta</button>
          </form>
        </section>
      </div>
    </main>
  )
}

export default Registro