import AuthLayout from '../features/auth/AuthLayout.jsx'
import RegisterForm from '../features/auth/RegisterForm.jsx'
import '../features/auth/auth.css'

export function RegisterPage() {
  return (
    <AuthLayout
      heading="Criar conta"
      subheading="Leva menos de um minuto e desbloqueia o matching por competências."
    >
      <RegisterForm />
    </AuthLayout>
  )
}

export default RegisterPage
