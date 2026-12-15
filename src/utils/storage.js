// Helpers para leer y escribir en localStorage
// En tests se puede hacer mock de localStorage

// Lee un valor JSON del localStorage
export function leerStorage(clave, valorPorDefecto) {
  try {
    const datos = localStorage.getItem(clave)
    if (datos === null) {
      return valorPorDefecto
    }
    return JSON.parse(datos)
  } catch {
    return valorPorDefecto
  }
}

// Guarda un valor JSON en localStorage
export function guardarStorage(clave, valor) {
  localStorage.setItem(clave, JSON.stringify(valor))
}

// Elimina una clave del localStorage
export function eliminarStorage(clave) {
  localStorage.removeItem(clave)
}
