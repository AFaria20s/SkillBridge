export function AuthLayout({ heading, subheading, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <aside className="auth-brand">
          <p className="auth-logo">SkillBridge</p>
          <h1 className="auth-brand-title">Encontra as pessoas certas para o teu projeto.</h1>
          <p className="auth-brand-text">
            Cria o teu perfil, mostra o que sabes fazer e participa em projetos onde as
            tuas competências fazem a diferença.
          </p>
          <ul className="auth-brand-points">
            <li>Perfil com competências e disponibilidade</li>
            <li>Matching por área e horários</li>
            <li>Convites e chat em cada projeto</li>
          </ul>
        </aside>

        <div className="auth-panel">
          <header className="auth-panel-header">
            <h2>{heading}</h2>
            <p className="auth-subtitle">{subheading}</p>
          </header>
          {children}
        </div>
      </section>
    </main>
  )
}

export default AuthLayout
