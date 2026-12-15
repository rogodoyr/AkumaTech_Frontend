import { createContext, useContext, useEffect, useState } from 'react'
import { leerStorage, guardarStorage, eliminarStorage } from '../utils/storage'
import {
  API_BASE,
  TOKEN_KEY,
  EVENTO_SESION_EXPIRADA,
  apiFetch,
  mensajeDeError,
  tokenExpirado,
} from '../utils/api'

const SesionContext = createContext(null)

// Recupera la sesión guardada solo si el token sigue vigente
function leerSesionGuardada() {
  const sesionGuardada = leerStorage('sesionActiva', null)

  if (!sesionGuardada || !sesionGuardada.token) {
    return null
  }

  if (tokenExpirado(sesionGuardada.token)) {
    eliminarStorage('sesionActiva')
    localStorage.removeItem(TOKEN_KEY)
    return null
  }

  return sesionGuardada
}

export function SesionProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesionGuardada)
  const [usuarios, setUsuarios] = useState([])

  function guardarSesion(datos, correoRespaldo) {
    const correo = datos.email || correoRespaldo
    const datosSesion = {
      nombre: correo.split('@')[0],
      correo: correo,
      rol: datos.rol === 'admin' ? 'admin' : 'usuario',
      token: datos.token,
    }

    guardarStorage('sesionActiva', datosSesion)
    localStorage.setItem(TOKEN_KEY, datos.token)
    setSesion(datosSesion)
    return datosSesion
  }

  function cerrarSesion() {
    eliminarStorage('sesionActiva')
    localStorage.removeItem(TOKEN_KEY)
    setSesion(null)
    setUsuarios([])
  }

  // Si el backend responde 401 (token vencido o inválido) se cierra la sesión
  useEffect(function () {
    window.addEventListener(EVENTO_SESION_EXPIRADA, cerrarSesion)
    return function () {
      window.removeEventListener(EVENTO_SESION_EXPIRADA, cerrarSesion)
    }
  }, [])

  // Al recargar la página se renueva el token para mantener la sesión activa
  useEffect(function () {
    if (!sesion) {
      return
    }

    renovarToken()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function renovarToken() {
    try {
      const respuesta = await apiFetch('/auth/refresh', { method: 'POST' })

      if (respuesta.ok) {
        const datos = await respuesta.json()
        guardarSesion(datos, sesion ? sesion.correo : '')
      }
    } catch {
      // Sin conexión: se mantiene la sesión local hasta que el token venza
    }
  }

  async function registrarUsuario(datos) {
    try {
      const respuesta = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: datos.correo, password: datos.password }),
      })

      if (respuesta.status === 409) {
        return { ok: false, mensaje: 'Este correo ya está registrado.' }
      }

      if (!respuesta.ok) {
        return {
          ok: false,
          mensaje: await mensajeDeError(respuesta, 'No fue posible registrar el usuario.'),
        }
      }

      return { ok: true, mensaje: '¡Registro exitoso! Ahora puedes iniciar sesión.' }
    } catch {
      return { ok: false, mensaje: 'No fue posible conectar con el backend.' }
    }
  }

  async function iniciarSesion(correo, password) {
    try {
      const respuesta = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: correo, password: password }),
      })

      if (!respuesta.ok) {
        return { ok: false, mensaje: 'Correo o contraseña incorrectos.' }
      }

      const datos = await respuesta.json()
      const datosSesion = guardarSesion(datos, correo)

      return {
        ok: true,
        mensaje: `¡Inicio de sesión exitoso! Bienvenido ${datosSesion.nombre}`,
      }
    } catch {
      return { ok: false, mensaje: 'No fue posible conectar con el backend.' }
    }
  }

  function esAdmin() {
    return sesion !== null && sesion.rol === 'admin'
  }

  // GET /api/auth/users (solo administrador)
  async function cargarUsuarios() {
    try {
      const respuesta = await apiFetch('/auth/users')

      if (!respuesta.ok) {
        return { ok: false, mensaje: 'No fue posible cargar los usuarios.' }
      }

      const lista = await respuesta.json()
      setUsuarios(lista)
      return { ok: true, mensaje: '' }
    } catch {
      return { ok: false, mensaje: 'No fue posible conectar con el backend.' }
    }
  }

  // DELETE /api/auth/delete/{email} (desactivación lógica, solo administrador)
  async function eliminarUsuario(correo) {
    try {
      const respuesta = await apiFetch(`/auth/delete/${encodeURIComponent(correo)}`, {
        method: 'DELETE',
      })

      if (!respuesta.ok) {
        return {
          ok: false,
          mensaje: await mensajeDeError(respuesta, 'No fue posible eliminar el usuario.'),
        }
      }

      await cargarUsuarios()
      return { ok: true, mensaje: 'Usuario eliminado.' }
    } catch {
      return { ok: false, mensaje: 'No fue posible conectar con el backend.' }
    }
  }

  const valor = {
    sesion: sesion,
    usuarios: usuarios,
    iniciarSesion: iniciarSesion,
    cerrarSesion: cerrarSesion,
    registrarUsuario: registrarUsuario,
    renovarToken: renovarToken,
    esAdmin: esAdmin,
    cargarUsuarios: cargarUsuarios,
    eliminarUsuario: eliminarUsuario,
  }

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}

export function useSesion() {
  const contexto = useContext(SesionContext)

  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de SesionProvider')
  }

  return contexto
}
