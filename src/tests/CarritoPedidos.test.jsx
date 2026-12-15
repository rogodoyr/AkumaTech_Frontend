// =============================================
// Pruebas de Carrito (checkout) y MisPedidos
// =============================================

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import Carrito from '../pages/Carrito'
import MisPedidos from '../pages/MisPedidos'
import { SesionProvider } from '../context/SesionContext'
import { CarritoProvider } from '../context/CarritoContext'
import { guardarStorage } from '../utils/storage'
import { crearBackendFalso, sembrarAdmin } from './helpers'

const producto = {
  id: 1,
  nombre: 'Mouse Gamer',
  precio: 10000,
  imagen: 'https://ejemplo.com/mouse.png',
  descripcion: 'Mouse de prueba',
  cantidad: 2,
}

function renderConProviders(ui) {
  return render(
    <SesionProvider>
      <CarritoProvider>{ui}</CarritoProvider>
    </SesionProvider>,
  )
}

// ---------------- CARRITO ----------------
describe('Página Carrito', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra carrito vacío cuando no hay productos', () => {
    renderConProviders(<Carrito navegar={vi.fn()} />)
    expect(screen.getByText('Tu carrito está vacío')).toBeTruthy()
  })

  it('vuelve al inicio desde carrito vacío', async () => {
    const navegar = vi.fn()
    renderConProviders(<Carrito navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: 'Ver productos' }))
    expect(navegar).toHaveBeenCalledWith('inicio')
  })

  it('lista productos del carrito y calcula totales', () => {
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    expect(screen.getByText('Mouse Gamer')).toBeTruthy()
    expect(screen.getByText('Mi Carrito')).toBeTruthy()
    // subtotal = 10000 * 2 = 20000, envío gratis
    expect(screen.getAllByText(/\$20\.000/).length).toBeGreaterThan(0)
  })

  it('aumenta y disminuye cantidad', async () => {
    guardarStorage('carrito', [{ ...producto, cantidad: 1 }])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: '+' }))
    expect(screen.getByText('2')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: '-' }))
    // cantidad 1 → el "-" deja el producto en el carrito
    expect(screen.getByText('Mouse Gamer')).toBeTruthy()
  })

  it('elimina un producto del carrito', async () => {
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(screen.queryByText('Mouse Gamer')).toBeNull()
    expect(screen.getByText('Tu carrito está vacío')).toBeTruthy()
  })

  it('aplica un código de descuento válido', async () => {
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.type(screen.getByPlaceholderText('Código de descuento'), 'AKUMA10')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))

    expect(screen.getByText(/¡Código aplicado!/)).toBeTruthy()
  })

  it('muestra error con código inválido', async () => {
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.type(screen.getByPlaceholderText('Código de descuento'), 'NOEXISTE')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))

    expect(screen.getByText(/Código no válido/)).toBeTruthy()
  })

  it('vacía el carrito si se confirma', async () => {
    guardarStorage('carrito', [producto])
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /Vaciar/i }))
    expect(screen.getByText('Tu carrito está vacío')).toBeTruthy()
  })

  it('no vacía si se cancela', async () => {
    guardarStorage('carrito', [producto])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /Vaciar/i }))
    expect(screen.getByText('Mouse Gamer')).toBeTruthy()
  })

  it('pide iniciar sesión si no hay sesión al pagar', async () => {
    guardarStorage('carrito', [producto])
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
    const navegar = vi.fn()
    renderConProviders(<Carrito navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: /Ir a pagar/ }))

    expect(alertSpy).toHaveBeenCalledWith('Debes iniciar sesión para realizar la compra')
    expect(navegar).toHaveBeenCalledWith('login')
  })

  it('completa el pago: crea el pedido en el backend y muestra el modal', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /Ir a pagar/ }))

    expect(await screen.findByText('¡Compra realizada!')).toBeTruthy()
    expect(screen.getByText(/Tu número de pedido es:/)).toBeTruthy()

    // El pedido quedó guardado en el backend, asociado al usuario autenticado
    expect(estado.pedidos).toHaveLength(1)
    expect(estado.pedidos[0].usuarioEmail).toBe('admin@gmail.com')

    // El carrito quedó vacío tras el pago
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.getByText('Tu carrito está vacío')).toBeTruthy()
  })

  it('muestra un error y conserva el carrito si el backend falla', async () => {
    // Sin backend disponible
    sembrarAdmin()
    guardarStorage('carrito', [producto])
    renderConProviders(<Carrito navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /Ir a pagar/ }))

    expect(await screen.findByText(/conectar con el backend/)).toBeTruthy()
    expect(screen.queryByText('¡Compra realizada!')).toBeNull()
    expect(screen.getByText('Mouse Gamer')).toBeTruthy()
  })
})

// ---------------- MIS PEDIDOS ----------------
const pedidoAdmin = {
  id: 1,
  numero: 'AK-00000001',
  fecha: '2026-01-01T10:00:00',
  usuarioEmail: 'admin@gmail.com',
  total: 20000,
  items: [{ productId: 1, nombre: 'Mouse Gamer', precio: 10000, cantidad: 2 }],
}

describe('Página MisPedidos', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra acceso denegado sin sesión', () => {
    renderConProviders(<MisPedidos navegar={vi.fn()} />)
    expect(screen.getByText('Acceso denegado')).toBeTruthy()
  })

  it('navega a login desde acceso denegado', async () => {
    const navegar = vi.fn()
    renderConProviders(<MisPedidos navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
    expect(navegar).toHaveBeenCalledWith('login')
  })

  it('muestra estado vacío sin pedidos', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<MisPedidos navegar={vi.fn()} />)

    expect(screen.getByText('Mis Pedidos')).toBeTruthy()
    expect(await screen.findByText(/Aún no registras pedidos/)).toBeTruthy()
  })

  it('lista solo los pedidos del usuario autenticado (GET /orders/mine)', async () => {
    crearBackendFalso({
      pedidos: [pedidoAdmin, { ...pedidoAdmin, id: 2, numero: 'AK-00000002', usuarioEmail: 'otro@gmail.com' }],
    })
    sembrarAdmin()
    renderConProviders(<MisPedidos navegar={vi.fn()} />)

    expect(await screen.findByText('Pedido: AK-00000001')).toBeTruthy()
    expect(screen.queryByText('Pedido: AK-00000002')).toBeNull()
    expect(screen.getByText(/Mouse Gamer/)).toBeTruthy()
  })

  it('vuelve a comprar un pedido anterior', async () => {
    crearBackendFalso({ pedidos: [pedidoAdmin] })
    sembrarAdmin()
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    const navegar = vi.fn()
    renderConProviders(<MisPedidos navegar={navegar} />)

    await userEvent.click(await screen.findByRole('button', { name: /Volver a comprar/ }))

    expect(navegar).toHaveBeenCalledWith('carrito')
    // Quedaron 2 unidades en el carrito
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('carrito'))[0].cantidad).toBe(2)
    })
  })

  it('muestra un error si el backend no responde', async () => {
    sembrarAdmin()
    renderConProviders(<MisPedidos navegar={vi.fn()} />)

    expect(await screen.findByText(/conectar con el backend/)).toBeTruthy()
  })

  it('va a comprar desde el estado vacío', async () => {
    crearBackendFalso()
    sembrarAdmin()
    const navegar = vi.fn()
    renderConProviders(<MisPedidos navegar={navegar} />)

    await userEvent.click(await screen.findByRole('button', { name: 'Ir a comprar' }))
    expect(navegar).toHaveBeenCalledWith('inicio')
  })
})
