import { describeApiError } from '../../utils/errors.js'

// mantidos aqui por compatibilidade; a fonte é utils/format.js
export { SKILL_LEVELS, formatDate, skillLevelLabel } from '../../utils/format.js'

export const STATUS_LABELS = {
  open: 'Aberto',
  closed: 'Fechado',
}

// quem pode convidar; em 'members' também se aceitam pedidos para entrar
export const JOIN_POLICY_LABELS = {
  owner_only: 'Só o dono',
  members: 'Todos os membros',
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

const PROJECT_ERROR_MESSAGES = {
  400: 'Dados inválidos. Verifica os campos assinalados.',
  401: 'A tua sessão expirou. Inicia sessão novamente.',
  403: 'Só o dono do projeto pode fazer esta alteração.',
  404: 'Este projeto já não existe.',
}

export function describeProjectError(error) {
  return describeApiError(error, PROJECT_ERROR_MESSAGES)
}
