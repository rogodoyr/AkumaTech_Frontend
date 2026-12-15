import { useEffect } from 'react'
import { useCarrito } from '../context/CarritoContext'
import { useSesion } from '../context/SesionContext'

// Panel principal de administración
function Admin({ navegar }) {
  const { productos, carrito } = useCarrito()
  const { usuarios, cargarUsuarios, sesion, cerrarSesion, esAdmin } = useSesion()

  useEffect(function () {
    if (sesion && esAdmin()) {
      cargarUsuarios()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Si no es admin, mostrar mensaje
  if (!sesion || !esAdmin()) {
    return (
      <main>
        <section className="admin-panel container">
          <h1>Acceso restringido</h1>
          <p>Debes iniciar sesión como administrador.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={function () {
              navegar('login')
            }}
          >
            Iniciar Sesión
          </button>
        </section>
      </main>
    )
  }

  function manejarCerrarSesion() {
    cerrarSesion()
    navegar('inicio')
  }

  return (
    <main>
      <section className="admin-panel container">
        <h1>Panel de Administración</h1>

        {/* ESTADÍSTICAS */}
        <div className="admin-stats row g-3">
          <div className="col-12 col-md-4">
            <div className="stat-card">
              <h3>Usuarios registrados</h3>
              <p id="total-usuarios" className="stat-number">
                {usuarios.length}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="stat-card">
              <h3>Productos</h3>
              <p id="total-productos" className="stat-number">
                {productos.length}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="stat-card">
              <h3>Items en carrito</h3>
              <p id="total-carritos" className="stat-number">
                {carrito.length}
              </p>
            </div>
          </div>
        </div>

        {/* ACCIONES RÁPIDAS | Panel de administracion */}
        <div className="admin-acciones">
          <h2>Acciones Rápidas</h2>

          <div className="acciones-grid row g-3">
            <div className="col-12 col-sm-6 col-lg-3">
              <button
                type="button"
                className="accion-card w-100"
                onClick={function () {
                  navegar('admin-usuarios')
                }}
              >
                👥 Gestionar Usuarios
              </button>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <button
                type="button"
                className="accion-card w-100"
                onClick={function () {
                  navegar('admin-productos')
                }}
              >
                📦 Gestionar Productos
              </button>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <button
                type="button"
                className="accion-card w-100"
                onClick={function () {
                  navegar('inicio')
                }}
              >
                🏠 Volver a la Tienda
              </button>
            </div>

            <div className="col-12 col-sm-6 col-lg-3">
              <button type="button" className="accion-card w-100" onClick={manejarCerrarSesion}>
                🚪 Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Admin
