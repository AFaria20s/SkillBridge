import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { THEME_STORAGE_KEY } from '../hooks/useTheme.js'
import ThemeToggle from './ThemeToggle.jsx'

describe('ThemeToggle', () => {
  afterEach(() => {
    window.localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('segue o sistema por defeito', () => {
    render(<ThemeToggle />)

    expect(screen.getByRole('button', { name: 'Sistema' }).getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('força o tema claro e guarda a escolha', () => {
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Claro' }))

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(screen.getByRole('button', { name: 'Claro' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('volta ao sistema e esquece a escolha', () => {
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Escuro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sistema' }))

    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('a versão compacta roda entre sistema, claro e escuro', () => {
    render(<ThemeToggle compact />)

    fireEvent.click(screen.getByRole('button', { name: /Mudar para Claro/ }))
    expect(document.documentElement.dataset.theme).toBe('light')

    fireEvent.click(screen.getByRole('button', { name: /Mudar para Escuro/ }))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
