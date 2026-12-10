import { describeApiError } from '../../utils/errors.js'

// motivos de recusa do servidor (409) traduzidos para português
const JOIN_CONFLICT_MESSAGES = {
  'Project is closed': 'O projeto está fechado a novos participantes.',
  'Project is full': 'O projeto já não tem vagas.',
  'User is already a member of this project': 'Esta pessoa já faz parte do projeto.',
  'There is already a pending invitation for this user': 'Já existe um convite ou pedido pendente para este projeto.',
}

const JOIN_ERROR_MESSAGES = {
  403: 'Não tens permissão para fazer isto neste projeto.',
  404: 'O projeto ou o utilizador já não existe.',
}

// mensagem para quando um convite ou pedido para entrar falha
export function describeJoinError(error) {
  if (error?.status === 409 && JOIN_CONFLICT_MESSAGES[error.message]) {
    return JOIN_CONFLICT_MESSAGES[error.message]
  }

  return describeApiError(error, JOIN_ERROR_MESSAGES)
}
