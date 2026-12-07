import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import TextField from '../../components/TextField.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import ResendVerification from './ResendVerification.jsx'
import { BIO_MAX_LENGTH, describeAuthError, translateFieldErrors, validateRegister } from './formUtils.js'

const INITIAL_VALUES = {
  name: '',
  email: '',
  course: '',
  bio: '',
  password: '',
  confirmPassword: '',
}

export function RegisterForm() {
  const { signUp } = useAuth()
  const formRef = useRef(null)
  const focusRequestedRef = useRef(false)

  const [values, setValues] = useState(INITIAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  // depois de criar a conta: email para onde foi o link de confirmação
  const [registeredEmail, setRegisteredEmail] = useState('')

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

    const errors = validateRegister(values)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      focusRequestedRef.current = true
      return
    }

    setIsSubmitting(true)

    try {
      const email = values.email.trim().toLowerCase()
      await signUp({
        name: values.name.trim(),
        email,
        course: values.course.trim() || undefined,
        bio: values.bio.trim() || undefined,
        password: values.password,
      })
      setRegisteredEmail(email)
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

  if (registeredEmail) {
    return (
      <div className="auth-form">
        <p className="form-success" role="status">
          Conta criada! Enviámos um link de confirmação para <strong>{registeredEmail}</strong>.
          Abre-o para ativares a conta (vê também a pasta de spam).
        </p>
        <ResendVerification email={registeredEmail} />
        <p className="auth-switch">
          Já confirmaste? <Link to="/login">Entrar</Link>
        </p>
      </div>
    )
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit} ref={formRef} noValidate>
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <TextField
        label="Nome"
        name="name"
        type="text"
        autoComplete="name"
        placeholder="O teu nome"
        value={values.name}
        onChange={handleChange}
        error={fieldErrors.name}
        required
        autoFocus
      />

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
      />

      <TextField
        label="Curso (opcional)"
        name="course"
        type="text"
        autoComplete="organization-title"
        placeholder="Ex.: Engenharia Informática"
        value={values.course}
        onChange={handleChange}
        error={fieldErrors.course}
        hint="Ajuda os colegas a perceber de onde vens."
      />

      <TextField
        label="Bio (opcional)"
        name="bio"
        multiline
        rows={3}
        maxLength={BIO_MAX_LENGTH}
        placeholder="Conta um pouco sobre ti e no que gostas de trabalhar."
        value={values.bio}
        onChange={handleChange}
        error={fieldErrors.bio}
        hint={`${values.bio.length}/${BIO_MAX_LENGTH} caracteres. Podes alterá-la depois no perfil.`}
      />

      <TextField
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange}
        error={fieldErrors.password}
        hint="Mínimo 8 caracteres."
        required
      />

      <TextField
        label="Confirmar senha"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={handleChange}
        error={fieldErrors.confirmPassword}
        required
      />

      <button type="submit" className="button-primary" disabled={isSubmitting}>
        {isSubmitting ? 'A criar conta…' : 'Criar conta'}
      </button>

      <p className="auth-switch">
        Já tens conta? <Link to="/login">Entrar</Link>
      </p>
    </form>
  )
}

export default RegisterForm
