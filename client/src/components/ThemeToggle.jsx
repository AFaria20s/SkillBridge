import Icon from './Icon.jsx'
import { THEMES, useTheme } from '../hooks/useTheme.js'

const LABELS = {
  system: 'Sistema',
  light: 'Claro',
  dark: 'Escuro',
}

const ICONS = {
  system: 'monitor',
  light: 'sun',
  dark: 'moon',
}

// compact: só um botão que roda entre os três temas (barras de topo);
// sem compact: controlo segmentado com os três visíveis (sidebar e menu)
export function ThemeToggle({ compact = false }) {
  const { theme, setTheme } = useTheme()

  if (compact) {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]

    return (
      <button
        type="button"
        className="icon-button"
        onClick={() => setTheme(next)}
        aria-label={`Tema: ${LABELS[theme]}. Mudar para ${LABELS[next]}`}
        title={`Tema: ${LABELS[theme]}`}
      >
        <Icon name={ICONS[theme]} />
      </button>
    )
  }

  return (
    <div className="theme-toggle" role="group" aria-label="Tema">
      {THEMES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={theme === option}
          className={`theme-toggle-option${theme === option ? ' theme-toggle-option--active' : ''}`}
          onClick={() => setTheme(option)}
          title={LABELS[option]}
        >
          <Icon name={ICONS[option]} size={16} />
          <span>{LABELS[option]}</span>
        </button>
      ))}
    </div>
  )
}

export default ThemeToggle
