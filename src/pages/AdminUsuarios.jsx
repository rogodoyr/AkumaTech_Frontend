import { useEffect, useState } from 'react'
import { useSesion } from '../context/SesionContext'

// Gestión de usuarios (solo admin): lee y desactiva usuarios mediante la API REST
function AdminUsuarios({ navegar }) {
  const { usuarios, cargarUsuarios, eliminarUsuario, sesion, esAdmin } = useSesion()
  const [error, setError] = useState('')

  useEffect(function () {
    if (sesion && esAdmin()) {
      cargarUsuarios().then(function (resultado) {
        if (!resultado.ok) {
          setError(resultado.mensaje)
        }
      })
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

  async function manejarEliminar(correo) {
    if (correo === sesion.correo) {
      alert('No puedes eliminar tu propia cuenta.')
      return
    }

    if (confirm('¿Estás seguro de eliminar este usuario?')) {
      const resultado = await eliminarUsuario(correo)
      setError(resultado.ok ? '' : resultado.mensaje)
    }
  }

  return (
    <main>
      <section className="admin-panel container">
        <h1>Gestionar Usuarios</h1>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={function () {
            navegar('admin')
          }}
        >
          ← Volver al panel
        </button>

        {error ? <p className="mensaje-error">{error}</p> : null}

        <h2>Lista de usuarios</h2>

        <div className="table-responsive">
          <table className="table table-dark table-striped table-hover align-middle tabla-admin">
            <thead>
              <tr>
                <th>ID</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(function (usuario) {
                return (
                  <tr key={usuario.id}>
                    <td>{usuario.id}</td>
                    <td>{usuario.email}</td>
                    <td>{usuario.admin ? 'admin' : 'usuario'}</td>
                    <td>{usuario.active ? 'Activo' : 'Inactivo'}</td>
                    <td>
                      {usuario.active ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={function () {
                            manejarEliminar(usuario.email)
                          }}
                        >
                          Eliminar
                        </button>
                      ) : null}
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

export default AdminUsuarios
