import AuthLayout from '../features/auth/AuthLayout.jsx'
import ForgotPasswordForm from '../features/auth/ForgotPasswordForm.jsx'
import '../features/auth/auth.css'

export function ForgotPasswordPage() {
  return (
    <AuthLayout
      heading="Recuperar senha"
      subheading="Indica o teu email e enviamos-te um link para escolheres uma senha nova."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  )
}

export default ForgotPasswordPage
