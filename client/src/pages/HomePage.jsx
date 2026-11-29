import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

export function HomePage() {
  const { user } = useAuth()

  return (
    <section className="home-page">
      <section className="home-card">
        <p className="home-eyebrow">Bem-vindo(a)</p>
        <h1>Olá, {user.name}</h1>
        <p className="home-text">
          Encontra projetos e colegas com as competências certas, ou cria o teu
          próprio grupo de trabalho.
        </p>

        <div className="home-actions">
          <Link to="/app/projetos" className="button-link">
            Ver projetos
          </Link>
        </div>
      </section>
    </section>
  )
}

export default HomePage
