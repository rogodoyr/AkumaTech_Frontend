
// Pruebas de ACCIONES DE USUARIO
// Simulan clics y escritura en formularios



import { render, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Login from '../pages/Login'
import { SesionProvider } from '../context/SesionContext'
import { crearBackendFalso } from './helpers'

function renderLogin(navegar) {
  return render(
    <SesionProvider>
      <Login navegar={navegar} />
    </SesionProvider>,
  )
}

describe('Login Page', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows error if email is empty', async () => {
    const { getByRole, findByText, container } = renderLogin(vi.fn())

    // Enviar el formulario sin datos (para saltar required del HTML)
    const form = container.querySelector('#login-form')
    fireEvent.submit(form)

    // find... espera a que el mensaje aparezca en el DOM
    const errorAlert = await findByText('El correo es obligatorio.')
    expect(errorAlert).toBeTruthy()
  })

  it('shows error if email domain is not allowed', async () => {
    const { getByLabelText, getByRole, findByText } = renderLogin(vi.fn())

    await userEvent.type(getByLabelText('Correo:'), 'ana@hotmail.com')
    await userEvent.type(getByLabelText('Contraseña:'), 'abcd')
    await userEvent.click(getByRole('button', { name: 'Iniciar Sesión' }))

    const error = await findByText(/Solo se permiten correos/)
    expect(error).toBeTruthy()
  })

  it('shows error if password is too short', async () => {
    const { getByLabelText, getByRole, findByText } = renderLogin(vi.fn())

    await userEvent.type(getByLabelText('Correo:'), 'ana@gmail.com')
    await userEvent.type(getByLabelText('Contraseña:'), 'ab')
    await userEvent.click(getByRole('button', { name: 'Iniciar Sesión' }))

    const error = await findByText(/entre 4 y 10/)
    expect(error).toBeTruthy()
  })

  it('login success calls navegar', async () => {
    // Backend simulado con un usuario registrado
    crearBackendFalso()
    vi.spyOn(window, 'alert').mockImplementation(() => {})

    const navegar = vi.fn()
    const { getByLabelText, getByRole } = renderLogin(navegar)

    await userEvent.type(getByLabelText('Correo:'), 'ana@gmail.com')
    await userEvent.type(getByLabelText('Contraseña:'), 'abcd')
    await userEvent.click(getByRole('button', { name: 'Iniciar Sesión' }))

    // La navegación ocurre cuando responde el backend
    await waitFor(() => expect(navegar).toHaveBeenCalledTimes(1))
    expect(navegar).toHaveBeenCalledWith('inicio')
  })

  it('muestra error si el backend rechaza las credenciales', async () => {
    crearBackendFalso()
    const navegar = vi.fn()
    const { getByLabelText, getByRole, findAllByText } = renderLogin(navegar)

    await userEvent.type(getByLabelText('Correo:'), 'ana@gmail.com')
    await userEvent.type(getByLabelText('Contraseña:'), 'zzzz')
    await userEvent.click(getByRole('button', { name: 'Iniciar Sesión' }))

    expect((await findAllByText('Correo o contraseña incorrectos.')).length).toBeGreaterThan(0)
    expect(navegar).not.toHaveBeenCalled()
  })
})
