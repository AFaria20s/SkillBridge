import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verifyEmail } from '../../api/auth.js'
import ResendVerification from './ResendVerification.jsx'

// o link só pode ser usado uma vez: o StrictMode corre os efeitos duas vezes em
// desenvolvimento, por isso as duas execuções partilham o mesmo pedido
const verifications = new Map()

function verifyOnce(token) {
  if (!verifications.has(token)) {
    verifications.set(token, verifyEmail(token))
  }

  return verifications.get(token)
}

export function VerifyEmailStatus() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [status, setStatus] = useState(token ? 'checking' : 'invalid')

  useEffect(() => {
    if (!token) {
      return undefined
    }

    let cancelled = false

    verifyOnce(token)
      .then(() => {
        if (!cancelled) {
          setStatus('verified')
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setStatus(error.status === 400 ? 'invalid' : 'error')
        }
      })

    return () => {
      cancelled = true
    }
  }, [token])

  if (status === 'checking') {
    return (
      <p className="auth-subtitle" role="status">
        A confirmar o teu email…
      </p>
    )
  }

  if (status === 'verified') {
    return (
      <div className="auth-form">
        <p className="form-success" role="status">
          Email confirmado! A tua conta está ativa e já podes entrar.
        </p>
        <Link to="/login" className="button-primary auth-link-button">
          Entrar
        </Link>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="auth-form">
        <p className="form-error" role="alert">
          Não foi possível confirmar o email agora. Verifica a tua ligação e abre o link outra vez.
        </p>
      </div>
    )
  }

  return (
    <div className="auth-form">
      <p className="form-error" role="alert">
        Este link é inválido ou já expirou. Se já confirmaste o email, podes entrar; senão pede um
        link novo.
      </p>
      <ResendVerification />
      <p className="auth-switch">
        <Link to="/login">Entrar</Link>
      </p>
    </div>
  )
}

export default VerifyEmailStatus
