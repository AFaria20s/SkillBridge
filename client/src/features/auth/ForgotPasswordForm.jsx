import { useState } from 'react'
import { Link } from 'react-router-dom'
import TextField from '../../components/TextField.jsx'
import { requestPasswordReset } from '../../api/auth.js'
import { describeAuthError, translateFieldErrors, validateForgotPassword } from './formUtils.js'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const errors = validateForgotPassword({ email })
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      event.currentTarget.querySelector('[aria-invalid="true"]')?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      const normalizedEmail = email.trim().toLowerCase()
      await requestPasswordReset(normalizedEmail)
      setSentTo(normalizedEmail)
    } catch (error) {
      setFieldErrors(translateFieldErrors(error.fieldErrors))
      setFormError(describeAuthError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sentTo) {
    return (
      <div className="auth-form">
        <p className="form-success" role="status">
          Se existir uma conta com <strong>{sentTo}</strong>, enviámos um link para redefinires a
          senha. Verifica a tua caixa de correio (e a pasta de spam).
        </p>
        <p className="auth-switch">
          <Link to="/login">Voltar a entrar</Link>
        </p>
      </div>
    )
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <TextField
        label="Email institucional"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nome@universidade.pt"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          setFieldErrors({})
        }}
        error={fieldErrors.email}
        required
        autoFocus
      />

      <button type="submit" className="button-primary" disabled={isSubmitting}>
        {isSubmitting ? 'A enviar…' : 'Enviar link'}
      </button>

      <p className="auth-switch">
        Lembraste-te? <Link to="/login">Entrar</Link>
      </p>
    </form>
  )
}

export default ForgotPasswordForm
