import { formatearPrecio } from '../utils/validaciones'
import { useCarrito } from '../context/CarritoContext'

// Tarjeta de producto del catálogo
function ProductoCard({ producto }) {
  const { agregarAlCarrito } = useCarrito()

  function manejarAgregar() {
    agregarAlCarrito(producto.id)
    alert('Producto añadido al carrito')
  }

  return (
    <article className="producto card h-100 border-0">
      <img
        src={producto.imagen}
        alt={producto.nombre}
        className="imagen-producto"
        width="300"
        height="300"
      />

      <h3>{producto.nombre}</h3>

      <p>{producto.descripcion}</p>

      <p>
        <strong>{formatearPrecio(producto.precio)}</strong>
      </p>

      <button type="button" className="btn btn-primary w-100">
        Ver producto
      </button>

      <button type="button" className="btn btn-primary w-100" onClick={manejarAgregar}>
        Añadir al carrito
      </button>
    </article>
  )
}

export default ProductoCard
