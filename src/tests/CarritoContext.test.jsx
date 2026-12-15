// =============================================
// Pruebas UNITARIAS de CarritoContext
// Cubren la lógica del carrito sin renderizar páginas
// =============================================

import { renderHook, act, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { CarritoProvider, useCarrito } from '../context/CarritoContext'
import { crearBackendFalso, sembrarAdmin } from './helpers'

function renderCarrito() {
  const wrapper = ({ children }) => <CarritoProvider>{children}</CarritoProvider>
  return renderHook(() => useCarrito(), { wrapper })
}

describe('CarritoContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('agregarAlCarrito', () => {
    it('agrega un producto nuevo con cantidad 1', () => {
      const { result } = renderCarrito()

      let ok
      act(() => {
        ok = result.current.agregarAlCarrito(1)
      })

      expect(ok).toBe(true)
      expect(result.current.carrito).toHaveLength(1)
      expect(result.current.carrito[0]).toMatchObject({ id: 1, cantidad: 1 })
      expect(result.current.cantidadTotal).toBe(1)
    })

    it('incrementa cantidad si el producto ya está en el carrito', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
        result.current.agregarAlCarrito(1)
      })

      expect(result.current.carrito).toHaveLength(1)
      expect(result.current.carrito[0].cantidad).toBe(2)
      expect(result.current.cantidadTotal).toBe(2)
    })

    it('devuelve false si el producto no existe', () => {
      const { result } = renderCarrito()

      let ok
      act(() => {
        ok = result.current.agregarAlCarrito(9999)
      })

      expect(ok).toBe(false)
      expect(result.current.carrito).toHaveLength(0)
    })
  })

  describe('aumentarCantidad', () => {
    it('suma 1 a la cantidad del producto', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
      })
      act(() => {
        result.current.aumentarCantidad(1)
      })

      expect(result.current.carrito[0].cantidad).toBe(2)
    })
  })

  describe('disminuirCantidad', () => {
    it('resta 1 si la cantidad es mayor a 1', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
        result.current.agregarAlCarrito(1)
      })
      act(() => {
        result.current.disminuirCantidad(1)
      })

      expect(result.current.carrito[0].cantidad).toBe(1)
    })

    it('elimina el producto si la cantidad llega a 0', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
      })
      act(() => {
        result.current.disminuirCantidad(1)
      })

      expect(result.current.carrito).toHaveLength(0)
    })

    it('no hace nada si el producto no está en el carrito', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
      })
      act(() => {
        result.current.disminuirCantidad(9999)
      })

      expect(result.current.carrito).toHaveLength(1)
      expect(result.current.carrito[0].cantidad).toBe(1)
    })
  })

  describe('eliminarDelCarrito', () => {
    it('quita el producto del carrito', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
        result.current.agregarAlCarrito(2)
      })
      act(() => {
        result.current.eliminarDelCarrito(1)
      })

      expect(result.current.carrito).toHaveLength(1)
      expect(result.current.carrito[0].id).toBe(2)
    })
  })

  describe('vaciarCarrito', () => {
    it('deja el carrito vacío', () => {
      const { result } = renderCarrito()

      act(() => {
        result.current.agregarAlCarrito(1)
        result.current.agregarAlCarrito(2)
      })
      act(() => {
        result.current.vaciarCarrito()
      })

      expect(result.current.carrito).toHaveLength(0)
      expect(result.current.cantidadTotal).toBe(0)
      expect(result.current.subtotal).toBe(0)
    })
  })

  describe('subtotal y cantidadTotal', () => {
    it('calcula el subtotal sumando precio * cantidad', () => {
      const { result } = renderCarrito()

      // Producto 1: $39.990
      act(() => {
        result.current.agregarAlCarrito(1)
        result.current.agregarAlCarrito(1)
      })

      expect(result.current.subtotal).toBe(39990 * 2)
      expect(result.current.cantidadTotal).toBe(2)
    })
  })

  describe('aplicarDescuento', () => {
    it('rechaza código vacío', () => {
      const { result } = renderCarrito()

      let res
      act(() => {
        res = result.current.aplicarDescuento('   ')
      })

      expect(res.ok).toBe(false)
      expect(res.porcentaje).toBe(0)
      expect(res.mensaje).toMatch(/Ingresa un código/)
    })

    it('rechaza código inválido', () => {
      const { result } = renderCarrito()

      let res
      act(() => {
        res = result.current.aplicarDescuento('NOEXISTE')
      })

      expect(res.ok).toBe(false)
      expect(res.mensaje).toMatch(/no válido/)
    })

    it('aplica un código válido (case-insensitive)', () => {
      const { result } = renderCarrito()

      let res
      act(() => {
        res = result.current.aplicarDescuento('akuma10')
      })

      expect(res.ok).toBe(true)
      expect(res.porcentaje).toBe(10)
      expect(res.mensaje).toMatch(/10%/)
    })
  })

  describe('productos vía API REST', () => {
    it('carga el catálogo con GET /products al montar', async () => {
      crearBackendFalso()
      const { result } = renderCarrito()

      await waitFor(() => expect(result.current.productos).toHaveLength(3))
      expect(result.current.productos[0].nombre).toBe('Audífonos Razer BlackShark V2 X')
    })

    it('usa el catálogo local si el backend no responde', async () => {
      const { result } = renderCarrito()

      // Sin backend: se mantiene el catálogo de respaldo
      await act(async () => {
        await result.current.cargarProductos()
      })

      expect(result.current.productos.length).toBeGreaterThan(3)
    })

    it('crea un producto con POST /products y recarga la lista', async () => {
      const { estado } = crearBackendFalso()
      sembrarAdmin()
      const { result } = renderCarrito()

      let res
      await act(async () => {
        res = await result.current.crearProducto({ nombre: 'Nuevo', precio: 1000, imagen: 'x.png', descripcion: '' })
      })

      expect(res.ok).toBe(true)
      expect(estado.productos).toHaveLength(4)
      expect(result.current.productos).toHaveLength(4)
    })

    it('actualiza un producto con PUT /products/{id}', async () => {
      const { estado } = crearBackendFalso()
      sembrarAdmin()
      const { result } = renderCarrito()

      await act(async () => {
        await result.current.actualizarProducto(1, { nombre: 'Renombrado', precio: 5000, imagen: 'x.png', descripcion: '' })
      })

      expect(estado.productos.find((p) => p.id === 1).nombre).toBe('Renombrado')
    })

    it('elimina un producto con DELETE /products/{id}', async () => {
      const { estado } = crearBackendFalso()
      sembrarAdmin()
      const { result } = renderCarrito()

      let res
      await act(async () => {
        res = await result.current.eliminarProducto(1)
      })

      expect(res.ok).toBe(true)
      expect(estado.productos).toHaveLength(2)
    })

    it('informa el error si el usuario no es administrador (403)', async () => {
      crearBackendFalso()
      const { result } = renderCarrito()

      let res
      await act(async () => {
        res = await result.current.eliminarProducto(1)
      })

      expect(res.ok).toBe(false)
    })
  })

  describe('crearPedido', () => {
    it('envía solo ids y cantidades; el total lo calcula el backend', async () => {
      const { estado, fetchMock } = crearBackendFalso()
      sembrarAdmin()
      localStorage.setItem('carrito', JSON.stringify([
        { id: 1, nombre: 'Audífonos', precio: 1, imagen: '', cantidad: 2 },
      ]))
      const { result } = renderCarrito()

      let res
      await act(async () => {
        res = await result.current.crearPedido(10, 0)
      })

      expect(res.ok).toBe(true)
      const llamada = fetchMock.mock.calls.find(([url]) => /\/orders$/.test(url))
      expect(JSON.parse(llamada[1].body).items).toEqual([{ productId: 1, cantidad: 2 }])
      // 39.990 x 2 = 79.980 - 10% = 71.982 (precio real de la base, no el enviado por el cliente)
      expect(estado.pedidos[0].total).toBe(71982)
    })

    it('devuelve error si no hay sesión (401)', async () => {
      crearBackendFalso()
      const { result } = renderCarrito()

      let res
      await act(async () => {
        res = await result.current.crearPedido(0, 0)
      })

      expect(res.ok).toBe(false)
    })
  })

  describe('useCarrito fuera de provider', () => {
    it('lanza error si no hay CarritoProvider', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      expect(() => renderHook(() => useCarrito())).toThrow(
        /useCarrito debe usarse dentro de CarritoProvider/,
      )
      spy.mockRestore()
    })
  })
})
