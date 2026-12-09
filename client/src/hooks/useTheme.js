import { useCallback, useSyncExternalStore } from 'react'

export const THEME_STORAGE_KEY = 'skillbridge.theme'
export const THEMES = ['system', 'light', 'dark']

const listeners = new Set()

function readTheme() {
  const theme = document.documentElement.dataset.theme
  return theme === 'light' || theme === 'dark' ? theme : 'system'
}

function applyTheme(theme) {
  const root = document.documentElement

  if (theme === 'light' || theme === 'dark') {
    root.dataset.theme = theme
  } else {
    delete root.dataset.theme
  }

  for (const listener of listeners) {
    listener()
  }
}

// outro separador mudou o tema: acompanha
function handleStorage(event) {
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue)
  }
}

function subscribe(listener) {
  listeners.add(listener)

  if (listeners.size === 1) {
    window.addEventListener('storage', handleStorage)
  }

  return () => {
    listeners.delete(listener)

    if (listeners.size === 0) {
      window.removeEventListener('storage', handleStorage)
    }
  }
}

function getServerSnapshot() {
  return 'system'
}

// tema escolhido: 'system' (segue o sistema operativo), 'light' ou 'dark'; fica guardado no browser
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerSnapshot)

  const setTheme = useCallback((nextTheme) => {
    try {
      if (nextTheme === 'light' || nextTheme === 'dark') {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
      } else {
        window.localStorage.removeItem(THEME_STORAGE_KEY)
      }
    } catch {
      // sem localStorage o tema vale só até fechar a página
    }

    applyTheme(nextTheme)
  }, [])

  return { theme, setTheme }
}

export default useTheme
