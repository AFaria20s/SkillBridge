import { useState } from 'react'
import TextField from '../../components/TextField.jsx'
import { resendVerification } from '../../api/auth.js'
import { describeAuthError, validateForgotPassword } from './formUtils.js'

// botão para pedir outro email de confirmação. Sem `email` mostra também o campo do email
export function ResendVerification({ email: knownEmail = '' }) {
  const [email, setEmail] = useState(knownEmail)
  const [emailError, setEmailError] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleResend() {
    setError('')

    const errors = validateForgotPassword({ email })

    if (errors.email) {
      setEmailError(errors.email)
      return
    }

    setStatus('sending')

    try {
      await resendVerification(email.trim().toLowerCase())
      setStatus('sent')
    } catch (requestError) {
      setError(describeAuthError(requestError))
      setStatus('idle')
    }
  }

  if (status === 'sent') {
    return (
      <p className="form-success" role="status">
        Enviámos um novo link de confirmação. Verifica a tua caixa de correio (e a pasta de spam).
      </p>
    )
  }

  return (
    <div className="auth-resend">
      {knownEmail ? null : (
        <TextField
          label="Email institucional"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nome@universidade.pt"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError('')
          }}
          error={emailError}
        />
      )}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        className="button-secondary"
        onClick={handleResend}
        disabled={status === 'sending'}
      >
        {status === 'sending' ? 'A enviar…' : 'Reenviar email de confirmação'}
      </button>
    </div>
  )
}

export default ResendVerification
