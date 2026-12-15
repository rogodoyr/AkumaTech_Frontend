import { useState } from 'react'
import { useCarrito } from '../context/CarritoContext'
import { useSesion } from '../context/SesionContext'
import { formatearPrecio } from '../utils/validaciones'

// CRUD de productos (solo admin)
function AdminProductos({ navegar }) {
  const { productos, crearProducto, actualizarProducto, eliminarProducto } = useCarrito()
  const { sesion, esAdmin } = useSesion()

  const [formulario, setFormulario] = useState({
    id: null,
    nombre: '',
    precio: '',
    imagen: '',
    descripcion: '',
  })

  const [error, setError] = useState('')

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

  function limpiarFormulario() {
    setFormulario({ id: null, nombre: '', precio: '', imagen: '', descripcion: '' })
    setError('')
  }

  async function manejarSubmit(event) {
    event.preventDefault()

    // Validaciones básicas
    if (formulario.nombre.trim() === '') {
      setError('El nombre es obligatorio.')
      return
    }

    const precio = parseInt(formulario.precio)
    if (isNaN(precio) || precio <= 0) {
      setError('El precio debe ser un número mayor a 0.')
      return
    }

    if (formulario.imagen.trim() === '') {
      setError('La imagen es obligatoria.')
      return
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      precio: precio,
      imagen: formulario.imagen.trim(),
      descripcion: formulario.descripcion.trim(),
    }

    // PUT si se edita, POST si es un producto nuevo
    const resultado =
      formulario.id !== null
        ? await actualizarProducto(formulario.id, datos)
        : await crearProducto(datos)

    if (!resultado.ok) {
      setError(resultado.mensaje)
      return
    }

    limpiarFormulario()
  }

  function editarProducto(id) {
    const producto = productos.find(function (p) {
      return p.id === id
    })

    if (producto) {
      setFormulario({
        id: producto.id,
        nombre: producto.nombre,
        precio: String(producto.precio),
        imagen: producto.imagen,
        descripcion: producto.descripcion || '',
      })
      setError('')
    }
  }

  async function manejarEliminar(id) {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      const resultado = await eliminarProducto(id)

      if (!resultado.ok) {
        setError(resultado.mensaje)
      }
    }
  }

  return (
    <main>
      <section className="admin-panel container">
        <h1>Gestionar Productos</h1>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={function () {
            navegar('admin')
          }}
        >
          ← Volver al panel
        </button>

        {/* FORMULARIO */}
        <form className="row g-3" onSubmit={manejarSubmit}>
          <h2 className="col-12">{formulario.id !== null ? 'Editar producto' : 'Nuevo producto'}</h2>

          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="nombre">Nombre:</label>
            <input
              type="text"
              className="form-control"
              id="nombre"
              autoComplete="off"
              value={formulario.nombre}
              onChange={function (e) {
                setFormulario({ ...formulario, nombre: e.target.value })
              }}
              placeholder="Nombre del producto"
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label" htmlFor="precio">Precio:</label>
            <input
              type="number"
              className="form-control"
              id="precio"
              value={formulario.precio}
              onChange={function (e) {
                setFormulario({ ...formulario, precio: e.target.value })
              }}
              placeholder="39990"
            />
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="imagen">URL de la imagen:</label>
            <input
              type="text"
              className="form-control"
              id="imagen"
              autoComplete="off"
              value={formulario.imagen}
              onChange={function (e) {
                setFormulario({ ...formulario, imagen: e.target.value })
              }}
              placeholder="https://... o /img/..."
            />
          </div>

          <div className="col-12">
            <label className="form-label" htmlFor="descripcion">Descripción:</label>
            <textarea
              className="form-control"
              id="descripcion"
              rows="3"
              value={formulario.descripcion}
              onChange={function (e) {
                setFormulario({ ...formulario, descripcion: e.target.value })
              }}
              placeholder="Descripción del producto"
            />
          </div>

          {error ? <p className="mensaje-error col-12">{error}</p> : null}

          <div className="col-12 d-flex gap-2">
            <button type="submit" className="btn btn-primary">
              {formulario.id !== null ? 'Guardar cambios' : 'Agregar producto'}
            </button>

            {formulario.id !== null ? (
              <button type="button" className="btn btn-secondary" onClick={limpiarFormulario}>
                Cancelar edición
              </button>
            ) : null}
          </div>
        </form>

        {/* TABLA DE PRODUCTOS */}
        <h2>Lista de productos</h2>

        <div className="table-responsive">
          <table className="table table-dark table-striped table-hover align-middle tabla-admin">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody id="tbody-productos">
              {productos.map(function (producto) {
                return (
                  <tr key={producto.id}>
                    <td>{producto.id}</td>
                    <td>{producto.nombre}</td>
                    <td>{formatearPrecio(producto.precio)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-light me-2"
                        onClick={function () {
                          editarProducto(producto.id)
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={function () {
                          manejarEliminar(producto.id)
                        }}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default AdminProductos
