// =============================================
// Pruebas UNITARIAS de SesionContext
// Cubren registro, login (JWT), roles, renovación de token y usuarios vía API
// El backend se simula con crearBackendFalso() (sin red real)
// =============================================

import { renderHook, act, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { SesionProvider, useSesion } from '../context/SesionContext'
import { EVENTO_SESION_EXPIRADA } from '../utils/api'
import { crearBackendFalso, sembrarAdmin, sembrarSesion } from './helpers'

function renderSesion() {
  const wrapper = ({ children }) => <SesionProvider>{children}</SesionProvider>
  return renderHook(() => useSesion(), { wrapper })
}

const datosUsuario = { correo: 'nuevo@gmail.com', password: 'abcd' }

describe('SesionContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('registrarUsuario', () => {
    it('registra un usuario nuevo mediante POST /auth/register', async () => {
      const { fetchMock } = crearBackendFalso()
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.registrarUsuario(datosUsuario)
      })

      expect(res.ok).toBe(true)
      const [url, opciones] = fetchMock.mock.calls[0]
      expect(url).toMatch(/\/auth\/register$/)
      expect(JSON.parse(opciones.body)).toEqual({ email: 'nuevo@gmail.com', password: 'abcd' })
    })

    it('rechaza un correo ya registrado (409)', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.registrarUsuario({ correo: 'ana@gmail.com', password: 'abcd' })
      })

      expect(res.ok).toBe(false)
      expect(res.mensaje).toMatch(/ya está registrado/)
    })

    it('informa cuando el backend no está disponible', async () => {
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.registrarUsuario(datosUsuario)
      })

      expect(res.ok).toBe(false)
      expect(res.mensaje).toMatch(/conectar con el backend/)
    })
  })

  describe('iniciarSesion', () => {
    it('inicia sesión y guarda token y rol entregados por el backend', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.iniciarSesion('ana@gmail.com', 'abcd')
      })

      expect(res.ok).toBe(true)
      expect(result.current.sesion).toMatchObject({ nombre: 'ana', correo: 'ana@gmail.com', rol: 'usuario' })
      expect(localStorage.getItem('akuma_token')).toBe(result.current.sesion.token)
    })

    it('rechaza credenciales incorrectas', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.iniciarSesion('ana@gmail.com', 'mala')
      })

      expect(res.ok).toBe(false)
      expect(result.current.sesion).toBeNull()
    })

    it('informa cuando el backend no está disponible', async () => {
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.iniciarSesion('ana@gmail.com', 'abcd')
      })

      expect(res.ok).toBe(false)
      expect(res.mensaje).toMatch(/conectar con el backend/)
    })
  })

  describe('cerrarSesion', () => {
    it('limpia la sesión activa y el token', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      await act(async () => {
        await result.current.iniciarSesion('ana@gmail.com', 'abcd')
      })
      act(() => {
        result.current.cerrarSesion()
      })

      expect(result.current.sesion).toBeNull()
      expect(localStorage.getItem('sesionActiva')).toBeNull()
      expect(localStorage.getItem('akuma_token')).toBeNull()
    })
  })

  describe('esAdmin (rol entregado por el backend)', () => {
    it('devuelve false sin sesión', () => {
      const { result } = renderSesion()
      expect(result.current.esAdmin()).toBe(false)
    })

    it('devuelve false para un usuario normal', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      await act(async () => {
        await result.current.iniciarSesion('ana@gmail.com', 'abcd')
      })

      expect(result.current.esAdmin()).toBe(false)
    })

    it('devuelve true cuando el backend informa rol admin', async () => {
      crearBackendFalso()
      const { result } = renderSesion()

      await act(async () => {
        await result.current.iniciarSesion('admin@gmail.com', 'admin123')
      })

      expect(result.current.sesion.rol).toBe('admin')
      expect(result.current.esAdmin()).toBe(true)
    })
  })

  describe('persistencia de la sesión al recargar', () => {
    it('recupera una sesión con token vigente', () => {
      crearBackendFalso()
      sembrarAdmin()

      const { result } = renderSesion()

      expect(result.current.sesion).toMatchObject({ correo: 'admin@gmail.com', rol: 'admin' })
    })

    it('descarta una sesión con token vencido', () => {
      sembrarSesion({ nombre: 'ana', correo: 'ana@gmail.com', rol: 'usuario', segundos: -60 })

      const { result } = renderSesion()

      expect(result.current.sesion).toBeNull()
      expect(localStorage.getItem('akuma_token')).toBeNull()
    })

    it('renueva el token con POST /auth/refresh al cargar', async () => {
      const { fetchMock } = crearBackendFalso()
      sembrarAdmin()
      const tokenAnterior = localStorage.getItem('akuma_token')

      const { result } = renderSesion()

      await waitFor(() => {
        expect(fetchMock.mock.calls.some(([url]) => /\/auth\/refresh$/.test(url))).toBe(true)
      })
      await waitFor(() => {
        expect(result.current.sesion.token).not.toBe(undefined)
      })
      // El rol se conserva tras renovar
      expect(result.current.sesion.rol).toBe('admin')
      expect(tokenAnterior).toBeTruthy()
    })
  })

  describe('sesión expirada', () => {
    it('cierra la sesión cuando la API responde 401', async () => {
      crearBackendFalso()
      sembrarAdmin()
      const { result } = renderSesion()

      act(() => {
        window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA))
      })

      expect(result.current.sesion).toBeNull()
    })
  })

  describe('usuarios (solo administrador)', () => {
    it('carga la lista con GET /auth/users', async () => {
      crearBackendFalso()
      sembrarAdmin()
      const { result } = renderSesion()

      await act(async () => {
        await result.current.cargarUsuarios()
      })

      expect(result.current.usuarios).toHaveLength(2)
      expect(result.current.usuarios[0]).toMatchObject({ email: 'admin@gmail.com', admin: true })
    })

    it('un usuario sin rol admin recibe error al cargar la lista', async () => {
      crearBackendFalso()
      sembrarSesion({ nombre: 'ana', correo: 'ana@gmail.com', rol: 'usuario' })
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.cargarUsuarios()
      })

      expect(res.ok).toBe(false)
    })

    it('desactiva un usuario con DELETE /auth/delete/{email}', async () => {
      const { estado } = crearBackendFalso()
      sembrarAdmin()
      const { result } = renderSesion()

      let res
      await act(async () => {
        res = await result.current.eliminarUsuario('ana@gmail.com')
      })

      expect(res.ok).toBe(true)
      expect(estado.cuentas.find((c) => c.email === 'ana@gmail.com').active).toBe(false)
    })
  })

  describe('useSesion fuera de provider', () => {
    it('lanza error si no hay SesionProvider', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      expect(() => renderHook(() => useSesion())).toThrow(/useSesion debe usarse dentro de SesionProvider/)
      spy.mockRestore()
    })
  })
})
