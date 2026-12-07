import { ApiError } from '../../api/client.js'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SERVER_FIELD_MESSAGES = {
  name: 'O nome deve ter entre 2 e 100 caracteres.',
  email: 'Introduz um email válido.',
  password: 'A senha deve ter entre 8 e 128 caracteres.',
  course: 'O curso não pode ter mais de 150 caracteres.',
  bio: 'A bio não pode ter mais de 500 caracteres.',
}

export const BIO_MAX_LENGTH = 500
export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED'

function emailError(email) {
  if (!email.trim()) {
    return 'Indica o teu email.'
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Introduz um email válido.'
  }

  return null
}

// regras para uma senha nova (registo e redefinição)
function newPasswordErrors({ password, confirmPassword }) {
  const errors = {}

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

export function validateLogin({ email, password }) {
  const errors = {}
  const emailMessage = emailError(email)

  if (emailMessage) {
    errors.email = emailMessage
  }

  if (!password) {
    errors.password = 'Indica a tua senha.'
  }

  return errors
}

export function validateRegister({ name, email, course, bio = '', password, confirmPassword }) {
  const errors = {}

  const trimmedName = name.trim()

  if (!trimmedName) {
    errors.name = 'Indica o teu nome.'
  } else if (trimmedName.length < 2) {
    errors.name = 'O nome tem de ter pelo menos 2 caracteres.'
  } else if (trimmedName.length > 100) {
    errors.name = 'O nome não pode ter mais de 100 caracteres.'
  }

  const emailMessage = emailError(email)

  if (emailMessage) {
    errors.email = emailMessage
  }

  if (course.trim().length > 150) {
    errors.course = 'O curso não pode ter mais de 150 caracteres.'
  }

  if (bio.trim().length > BIO_MAX_LENGTH) {
    errors.bio = `A bio não pode ter mais de ${BIO_MAX_LENGTH} caracteres.`
  }

  return { ...errors, ...newPasswordErrors({ password, confirmPassword }) }
}

export function validateForgotPassword({ email }) {
  const emailMessage = emailError(email)
  return emailMessage ? { email: emailMessage } : {}
}

export function validateResetPassword({ password, confirmPassword }) {
  return newPasswordErrors({ password, confirmPassword })
}

// o servidor responde 400 sem campos quando o link já não serve
export function isExpiredResetLink(error) {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    Object.keys(error.fieldErrors ?? {}).length === 0
  )
}

export function translateFieldErrors(fieldErrors = {}) {
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field]) => [
      field,
      SERVER_FIELD_MESSAGES[field] ?? 'Valor inválido.',
    ]),
  )
}

export function describeTooManyRequests(retryAfterSeconds) {
  if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) {
    return 'Fizeste demasiadas tentativas. Espera um pouco e tenta novamente.'
  }

  const minutes = Math.ceil(retryAfterSeconds / 60)
  const wait = minutes <= 1 ? '1 minuto' : `${minutes} minutos`
  return `Fizeste demasiadas tentativas. Tenta novamente daqui a ${wait}.`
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

  if (error.status === 403 && error.code === EMAIL_NOT_VERIFIED) {
    return 'Ainda não confirmaste o teu email. Abre o link que te enviámos ou pede um novo.'
  }

  if (error.status === 429) {
    return describeTooManyRequests(error.retryAfterSeconds)
  }

  if (error.status === 400) {
    return 'Dados inválidos. Verifica os campos assinalados.'
  }

  if (error.status >= 500) {
    return 'O servidor falhou. Tenta novamente daqui a pouco.'
  }

  return error.message || 'Ocorreu um erro inesperado. Tenta novamente.'
}
