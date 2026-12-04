import AuthLayout from '../features/auth/AuthLayout.jsx'
import ResetPasswordForm from '../features/auth/ResetPasswordForm.jsx'
import '../features/auth/auth.css'

export function ResetPasswordPage() {
  return (
    <AuthLayout heading="Redefinir senha" subheading="Escolhe uma senha nova para a tua conta.">
      <ResetPasswordForm />
    </AuthLayout>
  )
}

export default ResetPasswordPage
