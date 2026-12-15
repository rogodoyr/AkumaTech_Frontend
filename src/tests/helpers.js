// Utilidades compartidas por los tests: sesiones de prueba y un backend falso en memoria.
import { vi } from 'vitest'
import { guardarStorage } from '../utils/storage'
import { API_BASE, decodificarToken } from '../utils/api'

function base64Url(objeto) {
  return btoa(JSON.stringify(objeto)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

// Crea un JWT de prueba (sin firma real). "segundos" negativo = token vencido
export function crearToken(segundos = 3600, correo = 'user@gmail.com') {
  const payload = { sub: correo, exp: Math.floor(Date.now() / 1000) + segundos }
  return `${base64Url({ alg: 'HS256' })}.${base64Url(payload)}.firma`
}

export function sembrarSesion({ nombre, correo, rol, segundos = 3600 }) {
  const token = crearToken(segundos, correo)
  guardarStorage('sesionActiva', { nombre, correo, rol, token })
  localStorage.setItem('akuma_token', token)
}

export function sembrarAdmin() {
  sembrarSesion({ nombre: 'admin', correo: 'admin@gmail.com', rol: 'admin' })
}

export function sembrarUsuario() {
  sembrarSesion({ nombre: 'ana', correo: 'ana@gmail.com', rol: 'usuario' })
}

function respuesta(datos, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => datos }
}

// Backend falso: simula los endpoints REST de Spring Boot con datos en memoria
export function crearBackendFalso(inicial = {}) {
  const estado = {
    cuentas: inicial.cuentas || [
      { email: 'admin@gmail.com', password: 'admin123', rol: 'admin', id: 1, active: true },
      { email: 'ana@gmail.com', password: 'abcd', rol: 'usuario', id: 2, active: true },
    ],
    productos: inicial.productos || [
      { id: 1, nombre: 'Audífonos Razer BlackShark V2 X', precio: 39990, imagen: 'a.png', descripcion: 'x' },
      { id: 2, nombre: 'Mouse Logitech G Pro Wireless', precio: 133230, imagen: 'b.png', descripcion: 'y' },
      { id: 3, nombre: 'Teclado HyperX Alloy', precio: 49990, imagen: 'c.png', descripcion: 'z' },
    ],
    pedidos: inicial.pedidos || [],
    siguienteId: 100,
  }

  const fetchMock = vi.fn(async (url, opciones = {}) => {
    const ruta = String(url).replace(API_BASE, '')
    const metodo = (opciones.method || 'GET').toUpperCase()
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : null
    const auth = (opciones.headers && opciones.headers.Authorization) || ''
    const correoToken = auth ? decodificarToken(auth.replace('Bearer ', '')).sub : null
    const cuentaToken = estado.cuentas.find((c) => c.email === correoToken)

    const exigeAuth = !(metodo === 'GET' && ruta.startsWith('/products')) && !ruta.match(/^\/auth\/(login|register)$/)
    if (exigeAuth && !cuentaToken) return respuesta({}, 401)

    const soloAdmin =
      ruta === '/auth/users' || ruta.startsWith('/auth/delete/') ||
      (ruta.startsWith('/products') && metodo !== 'GET')
    if (soloAdmin && cuentaToken.rol !== 'admin') return respuesta({}, 403)

    if (ruta === '/auth/login' && metodo === 'POST') {
      const c = estado.cuentas.find((x) => x.email === cuerpo.email && x.password === cuerpo.password && x.active)
      return c ? respuesta({ token: crearToken(3600, c.email), email: c.email, rol: c.rol }) : respuesta({}, 401)
    }

    if (ruta === '/auth/register' && metodo === 'POST') {
      if (estado.cuentas.find((x) => x.email === cuerpo.email)) {
        return respuesta({ detail: 'El email ya está registrado' }, 409)
      }
      estado.cuentas.push({ email: cuerpo.email, password: cuerpo.password, rol: 'usuario', id: estado.siguienteId++, active: true })
      return respuesta({ token: crearToken(3600, cuerpo.email), email: cuerpo.email, rol: 'usuario' })
    }

    if (ruta === '/auth/refresh' && metodo === 'POST') {
      return respuesta({ token: crearToken(3600, cuentaToken.email), email: cuentaToken.email, rol: cuentaToken.rol })
    }

    if (ruta === '/auth/users' && metodo === 'GET') {
      return respuesta(estado.cuentas.map((c) => ({
        id: c.id, username: c.email, email: c.email, active: c.active, admin: c.rol === 'admin',
      })))
    }

    if (ruta.startsWith('/auth/delete/') && metodo === 'DELETE') {
      const email = decodeURIComponent(ruta.replace('/auth/delete/', ''))
      const c = estado.cuentas.find((x) => x.email === email)
      if (!c) return respuesta({ detail: 'Usuario no encontrado' }, 404)
      c.active = false
      return respuesta(null, 200)
    }

    if (ruta === '/products' && metodo === 'GET') return respuesta(estado.productos)

    if (ruta === '/products' && metodo === 'POST') {
      const nuevo = { id: estado.siguienteId++, ...cuerpo }
      estado.productos.push(nuevo)
      return respuesta(nuevo, 201)
    }

    const producto = ruta.match(/^\/products\/(\d+)$/)
    if (producto && metodo === 'PUT') {
      const i = estado.productos.findIndex((p) => p.id === Number(producto[1]))
      if (i < 0) return respuesta({ detail: 'Producto no encontrado' }, 404)
      estado.productos[i] = { ...estado.productos[i], ...cuerpo }
      return respuesta(estado.productos[i])
    }
    if (producto && metodo === 'DELETE') {
      estado.productos = estado.productos.filter((p) => p.id !== Number(producto[1]))
      return respuesta(null, 204)
    }

    if (ruta === '/orders' && metodo === 'POST') {
      const items = cuerpo.items.map((l) => {
        const p = estado.productos.find((x) => x.id === l.productId)
        return { productId: p.id, nombre: p.nombre, precio: p.precio, cantidad: l.cantidad }
      })
      const subtotal = items.reduce((t, i) => t + i.precio * i.cantidad, 0)
      const total = subtotal - Math.round((subtotal * (cuerpo.descuento || 0)) / 100) + (cuerpo.costoEnvio || 0)
      const id = estado.siguienteId++
      const pedido = { id, numero: 'AK-' + String(id).padStart(8, '0'), fecha: '2026-01-01T10:00:00', usuarioEmail: cuentaToken.email, total, items }
      estado.pedidos.push(pedido)
      return respuesta(pedido, 201)
    }

    if (ruta === '/orders/mine' && metodo === 'GET') {
      return respuesta(estado.pedidos.filter((p) => p.usuarioEmail === cuentaToken.email))
    }

    return respuesta({}, 404)
  })

  vi.stubGlobal('fetch', fetchMock)
  return { estado, fetchMock }
}
