import AuthLayout from '../features/auth/AuthLayout.jsx'
import LoginForm from '../features/auth/LoginForm.jsx'
import '../features/auth/auth.css'

export function LoginPage() {
  return (
    <AuthLayout
      heading="Entrar"
      subheading="Acede à tua conta para continuares a construir equipas."
    >
      <LoginForm />
    </AuthLayout>
  )
}

export default LoginPage
