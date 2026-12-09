export const SKILL_LEVELS = [
  { value: 1, label: '1 · Básico' },
  { value: 2, label: '2 · Intermédio' },
  { value: 3, label: '3 · Avançado' },
]

// nome do nível sem o número (ex.: "Intermédio")
export function skillLevelLabel(level) {
  return SKILL_LEVELS.find((item) => item.value === level)?.label.split(' · ')[1] ?? `Nível ${level}`
}

// data curta, ex.: "8 dez. 2026"
export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('pt-PT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// hora no formato 14:05
export function formatTime(isoDate) {
  return new Date(isoDate).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
}

// "agora", "há 5 min", "há 3 h", "ontem" ou a data curta
export function formatRelative(isoDate, now = Date.now()) {
  const diffMinutes = Math.round((now - new Date(isoDate).getTime()) / 60000)

  if (diffMinutes < 1) {
    return 'agora'
  }

  if (diffMinutes < 60) {
    return `há ${diffMinutes} min`
  }

  const diffHours = Math.round(diffMinutes / 60)

  if (diffHours < 24) {
    return `há ${diffHours} h`
  }

  if (diffHours < 48) {
    return 'ontem'
  }

  return formatDate(isoDate)
}

// "1 pessoa" / "3 pessoas"
export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`
}
