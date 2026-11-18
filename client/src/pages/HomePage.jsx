import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

export function HomePage() {
  const { user, signOut } = useAuth()

  return (
    <main className="home-page">
      <section className="home-card">
        <p className="home-eyebrow">Sessão iniciada</p>
        <h1>Olá, {user.name}</h1>
        <p className="home-text">
          A autenticação já está a funcionar. O dashboard, o perfil e o matching
          chegam nas próximas iterações.
        </p>

        <dl className="home-details">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Curso</dt>
            <dd>{user.course || 'Não indicado'}</dd>
          </div>
        </dl>

        <div className="home-actions">
          <Link to="/projetos" className="button-link">
            Ver projetos
          </Link>
          <button type="button" className="button-secondary" onClick={signOut}>
            Terminar sessão
          </button>
        </div>
      </section>
    </main>
  )
}

export default HomePage
