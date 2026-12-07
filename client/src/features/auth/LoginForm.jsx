import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import TextField from '../../components/TextField.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import ResendVerification from './ResendVerification.jsx'
import {
  describeAuthError,
  EMAIL_NOT_VERIFIED,
  translateFieldErrors,
  validateLogin,
} from './formUtils.js'

export function LoginForm() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const formRef = useRef(null)
  const focusRequestedRef = useRef(false)

  const [values, setValues] = useState({ email: '', password: '' })
  const [rememberMe, setRememberMe] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  // email de uma conta que ainda não foi confirmada (mostra o botão de reenvio)
  const [unverifiedEmail, setUnverifiedEmail] = useState('')

  useEffect(() => {
    if (!focusRequestedRef.current) {
      return
    }

    focusRequestedRef.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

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
    setUnverifiedEmail('')

    const errors = validateLogin(values)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      focusRequestedRef.current = true
      return
    }

    setIsSubmitting(true)

    const email = values.email.trim().toLowerCase()

    try {
      await signIn({
        email,
        password: values.password,
        rememberMe,
      })
      navigate('/app', { replace: true })
    } catch (error) {
      if (error.code === EMAIL_NOT_VERIFIED) {
        setUnverifiedEmail(email)
      }

      const serverFieldErrors = translateFieldErrors(error.fieldErrors)

      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors)
        focusRequestedRef.current = true
      }

      setFormError(describeAuthError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} ref={formRef} noValidate>
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      {unverifiedEmail ? <ResendVerification key={unverifiedEmail} email={unverifiedEmail} /> : null}

      <TextField
        label="Email institucional"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nome@universidade.pt"
        value={values.email}
        onChange={handleChange}
        error={fieldErrors.email}
        required
        autoFocus
      />

      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={handleChange}
        error={fieldErrors.password}
        required
      />

      <div className="auth-options">
        <label className="auth-checkbox">
          <input
            type="checkbox"
            name="rememberMe"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
          />
          Lembrar neste dispositivo
        </label>
        <Link to="/recuperar-palavra-passe">Esqueceste-te da senha?</Link>
      </div>

      <button type="submit" className="button-primary" disabled={isSubmitting}>
        {isSubmitting ? 'A entrar…' : 'Entrar'}
      </button>

      <p className="auth-switch">
        Ainda não tens conta? <Link to="/registar">Criar conta</Link>
      </p>
    </form>
  )
}

export default LoginForm
