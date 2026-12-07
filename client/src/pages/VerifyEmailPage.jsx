import AuthLayout from '../features/auth/AuthLayout.jsx'
import VerifyEmailStatus from '../features/auth/VerifyEmailStatus.jsx'
import '../features/auth/auth.css'

export function VerifyEmailPage() {
  return (
    <AuthLayout heading="Confirmar email" subheading="Falta só isto para ativares a tua conta.">
      <VerifyEmailStatus />
    </AuthLayout>
  )
}

export default VerifyEmailPage
