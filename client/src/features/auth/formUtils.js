import { ApiError } from '../../api/client.js'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SERVER_FIELD_MESSAGES = {
  name: 'O nome deve ter entre 2 e 100 caracteres.',
  email: 'Introduz um email válido.',
  password: 'A senha deve ter entre 8 e 128 caracteres.',
  course: 'O curso não pode ter mais de 150 caracteres.',
  bio: 'A bio não pode ter mais de 500 caracteres.',
}

export function validateLogin({ email, password }) {
  const errors = {}

  if (!email.trim()) {
    errors.email = 'Indica o teu email.'
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Introduz um email válido.'
  }

  if (!password) {
    errors.password = 'Indica a tua senha.'
  }

  return errors
}

export function validateRegister({ name, email, course, password, confirmPassword }) {
  const errors = {}

  const trimmedName = name.trim()

  if (!trimmedName) {
    errors.name = 'Indica o teu nome.'
  } else if (trimmedName.length < 2) {
    errors.name = 'O nome tem de ter pelo menos 2 caracteres.'
  } else if (trimmedName.length > 100) {
    errors.name = 'O nome não pode ter mais de 100 caracteres.'
  }

  if (!email.trim()) {
    errors.email = 'Indica o teu email.'
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Introduz um email válido.'
  }

  if (course.trim().length > 150) {
    errors.course = 'O curso não pode ter mais de 150 caracteres.'
  }

  if (!password) {
    errors.password = 'Define uma senha.'
  } else if (password.length < 8) {
    errors.password = 'A senha tem de ter pelo menos 8 caracteres.'
  } else if (password.length > 128) {
    errors.password = 'A senha não pode ter mais de 128 caracteres.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Repete a senha.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'As senhas não coincidem.'
  }

  return errors
}

export function translateFieldErrors(fieldErrors = {}) {
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field]) => [
      field,
      SERVER_FIELD_MESSAGES[field] ?? 'Valor inválido.',
    ]),
  )
}

export function describeAuthError(error) {
  if (!(error instanceof ApiError)) {
    return 'Ocorreu um erro inesperado. Tenta novamente.'
  }

  if (error.status === 0) {
    return error.message
  }

  if (error.status === 401) {
    return 'Email ou senha incorretos.'
  }

  if (error.status === 409) {
    return 'Este email já está registado.'
  }

  if (error.status === 400) {
    return 'Dados inválidos. Verifica os campos assinalados.'
  }

  if (error.status >= 500) {
    return 'O servidor falhou. Tenta novamente daqui a pouco.'
  }

  return error.message || 'Ocorreu um erro inesperado. Tenta novamente.'
}
