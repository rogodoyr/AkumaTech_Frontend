import Carrusel from '../components/Carrusel'
import ProductoCard from '../components/ProductoCard'
import { useCarrito } from '../context/CarritoContext'

// Página de inicio: carrusel + productos destacados
function Inicio() {
  const { productos } = useCarrito()

  return (
    <main>
      {/* CARRUSEL DE OFERTAS */}
      <Carrusel />

      {/* PRODUCTOS DESTACADOS */}
      <section className="productos-destacados" id="productos">
        <div className="container">
          <h2><strong>Productos Destacados</strong></h2>

          <div className="row g-4 justify-content-center contenedor-productos">
            {productos.map(function (producto) {
              return (
                <div className="col-12 col-sm-6 col-lg-3" key={producto.id}>
                  <ProductoCard producto={producto} />
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </main>
  )
}

export default Inicio
