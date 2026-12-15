// =============================================
// Pruebas UNITARIAS de storage.js
// =============================================

import { describe, it, expect, beforeEach } from 'vitest'
import {
  leerStorage,
  guardarStorage,
  eliminarStorage,
} from '../utils/storage'

describe('storage helpers', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('leerStorage devuelve el valor por defecto si no existe', () => {
    expect(leerStorage('nope', 'fallback')).toBe('fallback')
  })

  it('guardarStorage y leerStorage son inversos', () => {
    guardarStorage('clave', { a: 1 })
    expect(leerStorage('clave', null)).toEqual({ a: 1 })
  })

  it('leerStorage devuelve el valor por defecto si el JSON es inválido', () => {
    localStorage.setItem('roto', '{no-json')
    expect(leerStorage('roto', 'fallback')).toBe('fallback')
  })

  it('eliminarStorage borra la clave', () => {
    guardarStorage('clave', 1)
    eliminarStorage('clave')
    expect(localStorage.getItem('clave')).toBeNull()
  })
})
