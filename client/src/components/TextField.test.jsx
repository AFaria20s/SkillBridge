import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TextField from './TextField.jsx'

describe('TextField', () => {
  it('liga a etiqueta ao campo', () => {
    render(<TextField label="Email" name="email" />)

    expect(screen.getByLabelText('Email').getAttribute('name')).toBe('email')
  })

  it('mostra a dica quando não há erro', () => {
    render(<TextField label="Curso" hint="Opcional" />)

    expect(screen.getByText('Opcional')).toBeTruthy()
    expect(screen.getByLabelText('Curso').getAttribute('aria-invalid')).toBeNull()
  })

  it('mostra o erro no lugar da dica e marca o campo como inválido', () => {
    render(<TextField label="Curso" hint="Opcional" error="Demasiado longo" />)

    const input = screen.getByLabelText('Curso')

    expect(screen.getByRole('alert').textContent).toBe('Demasiado longo')
    expect(screen.queryByText('Opcional')).toBeNull()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
  })
})
