// Capa de acceso a la API REST del backend (Spring Boot).
// Centraliza la URL base, el header Authorization y el manejo de sesión expirada.

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:7778/api'

export const TOKEN_KEY = 'akuma_token'
export const EVENTO_SESION_EXPIRADA = 'akuma:sesion-expirada'

// Lee el token guardado
export function obtenerToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

// Decodifica el payload de un JWT (sin verificar firma: eso lo hace el backend)
export function decodificarToken(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(parte))
  } catch {
    return null
  }
}

// Indica si el token ya venció (o no se puede leer)
export function tokenExpirado(token) {
  const payload = decodificarToken(token)
  if (!payload || !payload.exp) {
    return true
  }
  return payload.exp * 1000 <= Date.now()
}

// fetch con JSON + Bearer token. Si el backend responde 401 con un token
// presente, avisa a la app para cerrar la sesión.
export async function apiFetch(ruta, opciones = {}) {
  const token = obtenerToken()
  const headers = { 'Content-Type': 'application/json', ...(opciones.headers || {}) }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const respuesta = await fetch(`${API_BASE}${ruta}`, { ...opciones, headers })

  if (respuesta.status === 401 && token) {
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA))
  }

  return respuesta
}

// Extrae un mensaje de error legible de una respuesta del backend
export async function mensajeDeError(respuesta, mensajePorDefecto) {
  try {
    const cuerpo = await respuesta.json()
    if (cuerpo.detail) {
      return cuerpo.detail
    }
  } catch {
    // Sin cuerpo JSON
  }
  return mensajePorDefecto
}
