export function PlaceholderPage({ title, description }) {
  return (
    <section className="placeholder-page">
      <section className="home-card">
        <p className="home-eyebrow">{title}</p>
        <h1>{title}</h1>
        <p className="home-text">{description}</p>
      </section>
    </section>
  )
}

export default PlaceholderPage
