import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import TextField from '../../components/TextField.jsx'
import { resetPassword } from '../../api/auth.js'
import {
  describeAuthError,
  isExpiredResetLink,
  translateFieldErrors,
  validateResetPassword,
} from './formUtils.js'

function InvalidLink() {
  return (
    <div className="auth-form">
      <p className="form-error" role="alert">
        Este link é inválido ou já expirou. Pede um novo para redefinires a senha.
      </p>
      <p className="auth-switch">
        <Link to="/recuperar-palavra-passe">Pedir novo link</Link>
      </p>
    </div>
  )
}

export function ResetPasswordForm() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [values, setValues] = useState({ password: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [linkExpired, setLinkExpired] = useState(false)
  const [isDone, setIsDone] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!token || linkExpired) {
    return <InvalidLink />
  }

  if (isDone) {
    return (
      <div className="auth-form">
        <p className="form-success" role="status">
          A tua senha foi alterada. Já podes entrar com a senha nova.
        </p>
        <p className="auth-switch">
          <Link to="/login">Entrar</Link>
        </p>
      </div>
    )
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => {
      if (!current[name]) {
        return current
      }

      const next = { ...current }
      delete next[name]
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const form = event.currentTarget
    const errors = validateResetPassword(values)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      form.querySelector('[aria-invalid="true"]')?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      await resetPassword({ token, password: values.password })
      setIsDone(true)
    } catch (error) {
      if (isExpiredResetLink(error)) {
        setLinkExpired(true)
        return
      }

      setFieldErrors(translateFieldErrors(error.fieldErrors))
      setFormError(describeAuthError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <TextField
        label="Senha nova"
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange}
        error={fieldErrors.password}
        hint="Mínimo 8 caracteres."
        required
        autoFocus
      />

      <TextField
        label="Confirmar senha nova"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={handleChange}
        error={fieldErrors.confirmPassword}
        required
      />

      <button type="submit" className="button-primary" disabled={isSubmitting}>
        {isSubmitting ? 'A guardar…' : 'Guardar senha nova'}
      </button>
    </form>
  )
}

export default ResetPasswordForm
