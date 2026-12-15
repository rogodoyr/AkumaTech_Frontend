import { useState, useEffect } from 'react'
import { useSesion } from '../context/SesionContext'
import { useCarrito } from '../context/CarritoContext'
import { formatearPrecio } from '../utils/validaciones'
import { apiFetch } from '../utils/api'

function MisPedidos({ navegar }) {
  const { sesion } = useSesion()
  const { agregarAlCarrito } = useCarrito() // 2. Obtenemos la función para agregar productos
  const [misPedidos, setMisPedidos] = useState([])

  const [error, setError] = useState('')

  // GET /api/orders/mine: pedidos del usuario autenticado
  useEffect(() => {
    if (!sesion) {
      return
    }

    async function cargarPedidos() {
      try {
        const respuesta = await apiFetch('/orders/mine')

        if (!respuesta.ok) {
          setError('No fue posible cargar tus pedidos.')
          return
        }

        setMisPedidos(await respuesta.json())
        setError('')
      } catch {
        setError('No fue posible conectar con el backend.')
      }
    }

    cargarPedidos()
  }, [sesion])

  // 3. Función para re-agregar todos los productos de un pedido anterior al carrito
  function manejarVolverAComprar(productos) {
    productos.forEach((producto) => {
      for (let i = 0; i < producto.cantidad; i++) {
        agregarAlCarrito(producto.productId)
      }
    })
    alert('¡Productos añadidos al carrito!')
    navegar('carrito')
  }

  // Si el usuario no ha iniciado sesión, mostrar acceso denegado
  if (!sesion) {
    return (
      <main>
        <section className="admin-panel container">
          <h1>Acceso denegado</h1>
          <p>Debes iniciar sesión para ver tus pedidos.</p>
          <button type="button" onClick={() => navegar('login')}>
            Iniciar Sesión
          </button>
        </section>
      </main>
    )
  }

  return (
    <main>
      <section className="carrito-page container">
        <h1>Mis Pedidos</h1>

        {error ? <p className="mensaje-error">{error}</p> : null}

        {misPedidos.length === 0 ? (
          <div className="carrito-vacio mt-4">
            <div className="carrito-vacio-icono">📦</div>
            <h2>Aún no registras pedidos en tu historial.</h2>
            <p>Tus futuras compras aparecerán aquí.</p>
            <button type="button" className="btn btn-primary" onClick={() => navegar('inicio')}>
              Ir a comprar
            </button>
          </div>
        ) : (
          <div className="row g-3 mt-3">
            {misPedidos.map((pedido) => (
              <div className="col-12" key={pedido.id}>
                <article className="card bg-dark text-light border-secondary">
                  <div className="card-body">
                    <div className="d-flex justify-content-between flex-wrap gap-2 border-bottom border-secondary pb-3 mb-3">
                      <h3 className="h5 m-0 text-danger">Pedido: {pedido.numero}</h3>
                      <span className="text-secondary">Fecha: {new Date(pedido.fecha).toLocaleString('es-CL')}</span>
                    </div>

                    <ul className="list-unstyled mb-3">
                      {pedido.items.map((producto, index) => (
                        <li key={index} className="d-flex justify-content-between my-1">
                          <span>{producto.cantidad}x {producto.nombre}</span>
                          <span>{formatearPrecio(producto.precio * producto.cantidad)}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Pie de la tarjeta con el botón y el total */}
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 border-top border-secondary pt-3">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => manejarVolverAComprar(pedido.items)}
                      >
                        🔄 Volver a comprar
                      </button>
                      <div className="fs-5">
                        <strong>Total pagado: {formatearPrecio(pedido.total)}</strong>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default MisPedidos