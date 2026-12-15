// =============================================
// Pruebas UNITARIAS de utils/api.js (cliente REST y manejo de JWT)
// =============================================

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  apiFetch,
  decodificarToken,
  tokenExpirado,
  mensajeDeError,
  EVENTO_SESION_EXPIRADA,
} from '../utils/api'
import { crearToken } from './helpers'

describe('JWT en el cliente', () => {
  it('decodifica el payload de un token', () => {
    expect(decodificarToken(crearToken(60, 'ana@gmail.com')).sub).toBe('ana@gmail.com')
  })

  it('devuelve null si el token está mal formado', () => {
    expect(decodificarToken('basura')).toBeNull()
  })

  it('detecta un token vigente y uno vencido', () => {
    expect(tokenExpirado(crearToken(3600))).toBe(false)
    expect(tokenExpirado(crearToken(-10))).toBe(true)
  })

  it('trata un token ilegible como vencido', () => {
    expect(tokenExpirado('basura')).toBe(true)
  })
})

describe('apiFetch', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('agrega el header Authorization cuando hay token', async () => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    localStorage.setItem('akuma_token', 'abc')

    await apiFetch('/products')

    const [url, opciones] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/products$/)
    expect(opciones.headers.Authorization).toBe('Bearer abc')
    expect(opciones.headers['Content-Type']).toBe('application/json')
  })

  it('no agrega Authorization sin token', async () => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/products')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('emite el evento de sesión expirada ante un 401 con token', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, status: 401 })))
    localStorage.setItem('akuma_token', 'abc')
    const escucha = vi.fn()
    window.addEventListener(EVENTO_SESION_EXPIRADA, escucha)

    await apiFetch('/auth/users')

    expect(escucha).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_SESION_EXPIRADA, escucha)
  })
})

describe('mensajeDeError', () => {
  it('usa el campo detail del backend', async () => {
    const r = { json: async () => ({ detail: 'Producto no encontrado' }) }
    expect(await mensajeDeError(r, 'x')).toBe('Producto no encontrado')
  })

  it('usa el mensaje por defecto si no hay JSON', async () => {
    const r = { json: async () => { throw new Error('sin json') } }
    expect(await mensajeDeError(r, 'por defecto')).toBe('por defecto')
  })
})
