// =============================================
// Pruebas de las páginas de ADMINISTRACIÓN
// Admin, AdminProductos y AdminUsuarios (consumen la API REST simulada)
// =============================================

import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import Admin from '../pages/Admin'
import AdminProductos from '../pages/AdminProductos'
import AdminUsuarios from '../pages/AdminUsuarios'
import { SesionProvider } from '../context/SesionContext'
import { CarritoProvider } from '../context/CarritoContext'
import { crearBackendFalso, sembrarAdmin, sembrarUsuario } from './helpers'

function renderConProviders(ui) {
  return render(
    <SesionProvider>
      <CarritoProvider>{ui}</CarritoProvider>
    </SesionProvider>,
  )
}

const NOMBRE_PRIMERO = 'Audífonos Razer BlackShark V2 X'

// Espera a que la lista de productos venga del backend (3 productos)
async function esperarProductos() {
  await waitFor(() => {
    expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(3)
  })
}

// ---------------- ADMIN ----------------
describe('Página Admin', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra acceso restringido sin sesión', () => {
    renderConProviders(<Admin navegar={vi.fn()} />)

    expect(screen.getByText('Acceso restringido')).toBeTruthy()
    expect(screen.getByText('Debes iniciar sesión como administrador.')).toBeTruthy()
  })

  it('redirige a login desde acceso restringido', async () => {
    const navegar = vi.fn()
    renderConProviders(<Admin navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }))
    expect(navegar).toHaveBeenCalledWith('login')
  })

  it('muestra acceso restringido a un usuario normal', () => {
    crearBackendFalso()
    sembrarUsuario()
    renderConProviders(<Admin navegar={vi.fn()} />)
    expect(screen.getByText('Acceso restringido')).toBeTruthy()
  })

  it('muestra el panel con estadísticas reales al admin', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<Admin navegar={vi.fn()} />)

    expect(screen.getByText('Panel de Administración')).toBeTruthy()
    expect(screen.getByText('Usuarios registrados')).toBeTruthy()
    expect(screen.getByText('Acciones Rápidas')).toBeTruthy()

    // Los totales vienen de GET /auth/users y GET /products
    await waitFor(() => {
      expect(document.getElementById('total-usuarios').textContent).toBe('2')
      expect(document.getElementById('total-productos').textContent).toBe('3')
    })
  })

  it('navega a gestión de usuarios y productos', async () => {
    crearBackendFalso()
    sembrarAdmin()
    const navegar = vi.fn()
    renderConProviders(<Admin navegar={navegar} />)

    await userEvent.click(screen.getByText(/Gestionar Usuarios/))
    expect(navegar).toHaveBeenCalledWith('admin-usuarios')

    await userEvent.click(screen.getByText(/Gestionar Productos/))
    expect(navegar).toHaveBeenCalledWith('admin-productos')

    await userEvent.click(screen.getByText(/Volver a la Tienda/))
    expect(navegar).toHaveBeenCalledWith('inicio')
  })

  it('cierra sesión y vuelve al inicio', async () => {
    crearBackendFalso()
    sembrarAdmin()
    const navegar = vi.fn()
    renderConProviders(<Admin navegar={navegar} />)

    await userEvent.click(screen.getByText(/Cerrar Sesión/))
    expect(navegar).toHaveBeenCalledWith('inicio')
    expect(localStorage.getItem('sesionActiva')).toBeNull()
  })
})

// ---------------- ADMIN PRODUCTOS ----------------
describe('Página AdminProductos', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra acceso restringido sin sesión de admin', () => {
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    expect(screen.getByText('Acceso restringido')).toBeTruthy()
  })

  it('muestra acceso restringido a un usuario normal', () => {
    crearBackendFalso()
    sembrarUsuario()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    expect(screen.getByText('Acceso restringido')).toBeTruthy()
  })

  it('muestra formulario y lista de productos desde la API', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)

    expect(screen.getByText('Gestionar Productos')).toBeTruthy()
    expect(screen.getByText('Nuevo producto')).toBeTruthy()
    expect(screen.getByText('Lista de productos')).toBeTruthy()
    await esperarProductos()
  })

  it('valida campos obligatorios al agregar', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy()

    await userEvent.type(screen.getByLabelText('Nombre:'), 'Teclado')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(screen.getByText('El precio debe ser un número mayor a 0.')).toBeTruthy()

    await userEvent.type(screen.getByLabelText('Precio:'), '1000')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(screen.getByText('La imagen es obligatoria.')).toBeTruthy()
  })

  it('agrega un producto nuevo con POST /products', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    await esperarProductos()

    await userEvent.type(screen.getByLabelText('Nombre:'), 'Teclado Nuevo')
    await userEvent.type(screen.getByLabelText('Precio:'), '25000')
    await userEvent.type(screen.getByLabelText('URL de la imagen:'), 'https://img.test/teclado.png')
    await userEvent.type(screen.getByLabelText('Descripción:'), 'Teclado mecánico')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))

    expect(await screen.findByText('Teclado Nuevo')).toBeTruthy()
    expect(estado.productos).toHaveLength(4)
    expect(screen.getByText('Nuevo producto')).toBeTruthy()
  })

  it('edita un producto existente con PUT /products/{id}', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    await esperarProductos()

    const fila = screen.getByText(NOMBRE_PRIMERO).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Editar' }))

    expect(screen.getByText('Editar producto')).toBeTruthy()
    expect(screen.getByLabelText('Nombre:')).toHaveValue(NOMBRE_PRIMERO)

    await userEvent.clear(screen.getByLabelText('Nombre:'))
    await userEvent.type(screen.getByLabelText('Nombre:'), 'Audífonos Renombrados')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Audífonos Renombrados')).toBeTruthy()
    expect(estado.productos.find((p) => p.id === 1).nombre).toBe('Audífonos Renombrados')
  })

  it('cancela la edición', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    await esperarProductos()

    const fila = screen.getByText(NOMBRE_PRIMERO).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Editar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar edición' }))

    expect(screen.getByText('Nuevo producto')).toBeTruthy()
    expect(screen.getByLabelText('Nombre:')).toHaveValue('')
  })

  it('elimina un producto con DELETE /products/{id} si se confirma', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    await esperarProductos()

    const fila = screen.getByText(NOMBRE_PRIMERO).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByText(NOMBRE_PRIMERO)).toBeNull())
    expect(estado.productos).toHaveLength(2)
  })

  it('no elimina si se cancela la confirmación', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderConProviders(<AdminProductos navegar={vi.fn()} />)
    await esperarProductos()

    const fila = screen.getByText(NOMBRE_PRIMERO).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    expect(screen.getByText(NOMBRE_PRIMERO)).toBeTruthy()
    expect(estado.productos).toHaveLength(3)
  })

  it('vuelve al panel', async () => {
    crearBackendFalso()
    sembrarAdmin()
    const navegar = vi.fn()
    renderConProviders(<AdminProductos navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: '← Volver al panel' }))
    expect(navegar).toHaveBeenCalledWith('admin')
  })
})

// ---------------- ADMIN USUARIOS ----------------
describe('Página AdminUsuarios', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('muestra acceso restringido sin sesión de admin', () => {
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)
    expect(screen.getByText('Acceso restringido')).toBeTruthy()
  })

  it('muestra acceso restringido a un usuario normal', () => {
    crearBackendFalso()
    sembrarUsuario()
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)
    expect(screen.getByText('Acceso restringido')).toBeTruthy()
  })

  it('lista los usuarios con su rol desde GET /auth/users', async () => {
    crearBackendFalso()
    sembrarAdmin()
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)

    expect(screen.getByText('Gestionar Usuarios')).toBeTruthy()
    const filaAdmin = (await screen.findByText('admin@gmail.com')).closest('tr')
    expect(within(filaAdmin).getByText('admin')).toBeTruthy()
    const filaAna = screen.getByText('ana@gmail.com').closest('tr')
    expect(within(filaAna).getByText('usuario')).toBeTruthy()
  })

  it('no permite eliminar la propia cuenta', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)

    const fila = (await screen.findByText('admin@gmail.com')).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    expect(alertSpy).toHaveBeenCalledWith('No puedes eliminar tu propia cuenta.')
    expect(estado.cuentas.find((c) => c.email === 'admin@gmail.com').active).toBe(true)
  })

  it('desactiva un usuario con DELETE /auth/delete/{email} si se confirma', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)

    const fila = (await screen.findByText('ana@gmail.com')).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => {
      expect(estado.cuentas.find((c) => c.email === 'ana@gmail.com').active).toBe(false)
    })
    expect(await screen.findByText('Inactivo')).toBeTruthy()
  })

  it('no elimina si se cancela la confirmación', async () => {
    const { estado } = crearBackendFalso()
    sembrarAdmin()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderConProviders(<AdminUsuarios navegar={vi.fn()} />)

    const fila = (await screen.findByText('ana@gmail.com')).closest('tr')
    await userEvent.click(within(fila).getByRole('button', { name: 'Eliminar' }))

    expect(estado.cuentas.find((c) => c.email === 'ana@gmail.com').active).toBe(true)
  })

  it('vuelve al panel', async () => {
    crearBackendFalso()
    sembrarAdmin()
    const navegar = vi.fn()
    renderConProviders(<AdminUsuarios navegar={navegar} />)

    await userEvent.click(screen.getByRole('button', { name: '← Volver al panel' }))
    expect(navegar).toHaveBeenCalledWith('admin')
  })
})
