import { ApiError } from '../../api/client.js'

export const SKILL_LEVELS = [
  { value: 1, label: '1 · Básico' },
  { value: 2, label: '2 · Intermédio' },
  { value: 3, label: '3 · Avançado' },
]

// nome do nível sem o número (ex.: "Intermédio")
export function skillLevelLabel(level) {
  return SKILL_LEVELS.find((item) => item.value === level)?.label.split(' · ')[1] ?? `Nível ${level}`
}

export const STATUS_LABELS = {
  open: 'Aberto',
  closed: 'Fechado',
}

const SERVER_FIELD_MESSAGES = {
  title: 'O título deve ter entre 3 e 120 caracteres.',
  description: 'A descrição é obrigatória e não pode ter mais de 2000 caracteres.',
  maxMembers: 'O número de membros deve estar entre 2 e 20.',
  requiredSkills: 'Verifica as competências (máximo 20, nível de 1 a 3).',
}

export function validateProject({ title, description, maxMembers, requiredSkills }) {
  const errors = {}
  const trimmedTitle = title.trim()
  const trimmedDescription = description.trim()
  const members = Number(maxMembers)

  if (!trimmedTitle) {
    errors.title = 'Indica o título do projeto.'
  } else if (trimmedTitle.length < 3) {
    errors.title = 'O título tem de ter pelo menos 3 caracteres.'
  } else if (trimmedTitle.length > 120) {
    errors.title = 'O título não pode ter mais de 120 caracteres.'
  }

  if (!trimmedDescription) {
    errors.description = 'Descreve o projeto e o que procuras.'
  } else if (trimmedDescription.length > 2000) {
    errors.description = 'A descrição não pode ter mais de 2000 caracteres.'
  }

  if (!Number.isInteger(members) || members < 2 || members > 20) {
    errors.maxMembers = 'Escolhe um número de membros entre 2 e 20.'
  }

  if (requiredSkills.length > 20) {
    errors.requiredSkills = 'Podes indicar no máximo 20 competências.'
  }

  return errors
}

// The server reports nested fields like "requiredSkills.0.name"; keep only the top-level name.
export function translateProjectFieldErrors(fieldErrors = {}) {
  const translated = {}

  for (const field of Object.keys(fieldErrors)) {
    const topLevelField = field.split('.')[0]
    translated[topLevelField] = SERVER_FIELD_MESSAGES[topLevelField] ?? 'Valor inválido.'
  }

  return translated
}

export function describeProjectError(error) {
  if (!(error instanceof ApiError)) {
    return 'Ocorreu um erro inesperado. Tenta novamente.'
  }

  if (error.status === 0) {
    return error.message
  }

  if (error.status === 400) {
    return 'Dados inválidos. Verifica os campos assinalados.'
  }

  if (error.status === 401) {
    return 'A tua sessão expirou. Inicia sessão novamente.'
  }

  if (error.status === 403) {
    return 'Só o dono do projeto pode fazer esta alteração.'
  }

  if (error.status === 404) {
    return 'Este projeto já não existe.'
  }

  if (error.status >= 500) {
    return 'O servidor falhou. Tenta novamente daqui a pouco.'
  }

  return error.message || 'Ocorreu um erro inesperado. Tenta novamente.'
}

export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('pt-PT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
