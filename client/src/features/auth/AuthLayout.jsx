import { Link } from 'react-router-dom'
import BrandMark from '../../components/BrandMark.jsx'
import Icon from '../../components/Icon.jsx'
import ThemeToggle from '../../components/ThemeToggle.jsx'

const HIGHLIGHTS = [
  {
    icon: 'user',
    title: 'Um perfil que mostra o que sabes',
    text: 'Competências com nível e a tua disponibilidade semanal, num só sítio.',
  },
  {
    icon: 'users',
    title: 'Equipas com as peças certas',
    text: 'Publica a ideia, diz o que falta e convida quem encaixa.',
  },
  {
    icon: 'chat',
    title: 'Conversa onde o projeto vive',
    text: 'Cada projeto tem o seu chat, só para quem está na equipa.',
  },
]

export function AuthLayout({ heading, subheading, children }) {
  return (
    <div className="auth-page">
      <main className="auth-panel">
        <div className="auth-topbar">
          <Link to="/" className="auth-home-link" aria-label="SkillBridge, página inicial">
            <BrandMark withName />
          </Link>
          <ThemeToggle compact />
        </div>

        <div className="auth-panel-inner">
          <header className="auth-panel-header">
            <h1>{heading}</h1>
            <p className="auth-subtitle">{subheading}</p>
          </header>
          {children}
        </div>

        <p className="auth-footnote">Projeto académico · SIR 2026/27</p>
      </main>

      <aside className="auth-brand" aria-label="Sobre o SkillBridge">
        <p className="auth-brand-title">Encontra as pessoas certas para o teu projeto.</p>
        <ul className="auth-brand-points">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title}>
              <Icon name={item.icon} size={20} strokeWidth={1.5} />
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

export default AuthLayout
