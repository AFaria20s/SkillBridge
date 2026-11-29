import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import TextField from '../../components/TextField.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { describeAuthError, translateFieldErrors, validateLogin } from './formUtils.js'

export function LoginForm() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const formRef = useRef(null)
  const focusRequestedRef = useRef(false)

  const [values, setValues] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    const errors = validateLogin(values)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      focusRequestedRef.current = true
      return
    }

    setIsSubmitting(true)

    try {
      await signIn({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      })
      navigate('/app', { replace: true })
    } catch (error) {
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

      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nome@exemplo.pt"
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
