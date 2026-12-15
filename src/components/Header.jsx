import { useState } from 'react'
import { useSesion } from '../context/SesionContext'
import { useCarrito } from '../context/CarritoContext'


// Encabezado con logo, navegación y contador del carrito
function Header({ navegar }) {
  const { sesion, cerrarSesion, esAdmin } = useSesion()
  const { cantidadTotal } = useCarrito()
  const [menuAbierto, setMenuAbierto] = useState(false)

  function manejarCerrarSesion() {
    cerrarSesion()
    navegar('inicio')
  }

  return (
    <header>
      <nav className="navbar navbar-expand-lg navbar-dark" data-bs-theme="dark">
        <div className="container">
          {/* LOGO CON VIDEO */}
          <div className="logo-container navbar-brand">
          <span className="logo-text neon-glow">Akuma</span>
          <a
            href="#"
            className="logo-video-link"
            aria-label="Ir al inicio de AkumaTech"
            onClick={function (e) {
              e.preventDefault()
              navegar('inicio')
            }}
          >
            <video className="logo-video" autoPlay loop muted playsInline>
              <source src="/img/cara akuma.webm" type="video/webm" />
            </video>
          </a>
          <span className="logo-text neon-glow">Tech</span>
        </div>

        <button
          className="navbar-toggler"
          type="button"
          aria-label="Abrir menú de navegación"
          aria-expanded={menuAbierto}
          aria-controls="menu-principal"
          onClick={function () {
            setMenuAbierto(!menuAbierto)
          }}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          className={'collapse navbar-collapse' + (menuAbierto ? ' show' : '')}
          id="menu-principal"
          onClick={function () {
            setMenuAbierto(false)
          }}
        >
          {/* MENU DE NAVEGACION */}
          <ul className="navbar-nav ms-auto align-items-lg-center">
          <li className="nav-item">
            <a className="nav-link"
              href="#"
              onClick={function (e) {
                e.preventDefault()
                navegar('inicio')
              }}
            >
              <strong>Inicio</strong>
            </a>
          </li>

          <li className="nav-item">
            <a className="nav-link"
              href="#"
              onClick={function (e) {
                e.preventDefault()
                navegar('inicio')
                setTimeout(function () {
                  const seccion = document.getElementById('productos')
                  if (seccion) {
                    seccion.scrollIntoView({ behavior: 'smooth' })
                  }
                }, 100)
              }}
            >
              <strong>Productos</strong>
            </a>
          </li>

          {sesion ? (
            <>
              <li className="nav-item">
                <a className="nav-link" href="#">
                  <strong>👤 {sesion.nombre}</strong>
                </a>
              </li>
              {/* mis pedidos */}
              <li className="nav-item">
                <a className="nav-link"
                href="#"
                onClick={function (e) {
                  e.preventDefault()
                  navegar('mis-pedidos')
                }}
                >
                  <strong>Mis Pedidos</strong>
                </a>
              </li>

              {esAdmin() ? (
                <li className="nav-item">
                  <a className="nav-link"
                    href="#"
                    onClick={function (e) {
                      e.preventDefault()
                      navegar('admin')
                    }}
                  >
                    <strong>Panel Admin</strong>
                  </a>
                </li>
              ) : null}

              <li className="nav-item">
                <a className="nav-link" href="#" onClick={manejarCerrarSesion}>
                  <strong>Cerrar Sesión</strong>
                </a>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <a className="nav-link"
                  href="#"
                  onClick={function (e) {
                    e.preventDefault()
                    navegar('login')
                  }}
                >
                  <strong>Iniciar Sesión</strong>
                </a>
              </li>

              <li className="nav-item">
                <a className="nav-link"
                  href="#"
                  onClick={function (e) {
                    e.preventDefault()
                    navegar('registro')
                  }}
                >
                  <strong>Registro</strong>
                </a>
              </li>
            </>
          )}

          {/* CARRITO */}
          <li className="nav-item">
            <a
              href="#"
              className="enlace-carrito"
              onClick={function (e) {
                e.preventDefault()
                navegar('carrito')
              }}
            >
              🛒<strong>Carrito</strong>
              <span id="cantidad-carrito">{cantidadTotal}</span>
            </a>
          </li>
          </ul>
        </div>
        </div>
      </nav>
    </header>
  )
}

export default Header
