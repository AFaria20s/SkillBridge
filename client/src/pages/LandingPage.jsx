import { Link } from 'react-router-dom'
import BrandMark from '../components/BrandMark.jsx'
import Icon from '../components/Icon.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import './landing.css'

const STEPS = [
  {
    title: 'Cria o teu perfil',
    text: 'Indica as competências que dominas, de básico a avançado, e as manhãs ou tardes em que estás livre.',
  },
  {
    title: 'Publica ou explora',
    text: 'Lança a tua ideia com as competências que faltam, ou pesquisa projetos abertos por área.',
  },
  {
    title: 'Fecha a equipa',
    text: 'Responde a convites, aprova pedidos e combina tudo no chat que cada projeto tem.',
  },
]

const FEATURES = [
  {
    icon: 'user',
    title: 'Perfil com nível e horário',
    text: 'Três níveis por competência e uma grelha semanal simples. Quem te procura percebe logo se encaixas.',
  },
  {
    icon: 'search',
    title: 'Projetos fáceis de filtrar',
    text: 'Pesquisa por título, competência ou estado. Cada projeto mostra as vagas que ainda tem.',
  },
  {
    icon: 'bell',
    title: 'Convites sem perder o fio',
    text: 'Convites e pedidos ficam reunidos nas notificações, com aceitar e recusar à distância de um toque.',
  },
  {
    icon: 'chat',
    title: 'Um chat por equipa',
    text: 'Mensagens em tempo real só para os membros do projeto, sem misturar com o grupo da turma.',
  },
]

const FAQS = [
  {
    question: 'O SkillBridge é gratuito?',
    answer: 'Sim. Crias conta, completas o perfil e exploras projetos sem custos.',
  },
  {
    question: 'Preciso de experiência para participar?',
    answer: 'Não. Cada competência tem um nível, por isso há lugar para quem está a começar e para quem já domina.',
  },
  {
    question: 'Posso criar um projeto para uma cadeira?',
    answer: 'Claro. Publica a ideia, indica as competências que procuras e o número de pessoas de que precisas.',
  },
  {
    question: 'Como sei se uma equipa é para mim?',
    answer: 'Antes de aceitar um convite vês a descrição do projeto e o perfil de quem já está na equipa.',
  },
]

// excerto estático com o mesmo aspeto do produto (usa as classes reais, por isso segue o tema)
function ProductGlimpse() {
  return (
    <div className="glimpse" aria-hidden="true">
      <article className="card glimpse-project">
        <div className="glimpse-project-top">
          <strong>EcoTrack</strong>
          <span className="pill pill--dot pill--brand">Aberto</span>
        </div>
        <p>App para medir hábitos sustentáveis no campus. Procuramos quem goste de dados e de interfaces.</p>
        <ul className="glimpse-skills">
          <li className="skill-chip">
            React <span className="skill-level">2</span>
          </li>
          <li className="skill-chip">
            UI/UX <span className="skill-level">1</span>
          </li>
          <li className="skill-chip">
            Python <span className="skill-level">3</span>
          </li>
        </ul>
        <div className="glimpse-team">
          <span className="avatar avatar--sm">MC</span>
          <span className="avatar avatar--sm">RA</span>
          <span className="glimpse-spots">2 de 4 vagas preenchidas</span>
        </div>
      </article>

      <div className="card glimpse-chat">
        <p className="glimpse-chat-from">Rita</p>
        <p className="glimpse-bubble">Quinta à tarde dá para todos?</p>
        <p className="glimpse-bubble glimpse-bubble--own">Dá! Levo o protótipo.</p>
      </div>
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <Link className="landing-brand" to="/" aria-label="SkillBridge, início">
            <BrandMark withName />
          </Link>
          <nav className="landing-nav" aria-label="Secções da página">
            <a href="#como-funciona">Como funciona</a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#faq">Perguntas</a>
          </nav>
          <div className="landing-header-actions">
            <ThemeToggle compact />
            <Link className="button-ghost" to="/login">
              Entrar
            </Link>
            <Link className="button-primary landing-header-cta" to="/registar">
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main id="conteudo">
        <section className="landing-hero">
          <div className="landing-container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">Para estudantes com ideias</p>
              <h1>Encontra a equipa certa para o teu próximo projeto.</h1>
              <p className="hero-lead">
                Mostra o que sabes fazer e quando estás disponível. Junta-te a projetos onde fazes
                falta, ou reúne as pessoas que faltam ao teu.
              </p>
              <div className="hero-actions">
                <Link className="button-primary landing-button" to="/registar">
                  Criar o meu perfil
                  <Icon name="arrowRight" size={18} />
                </Link>
                <a className="button-ghost landing-button" href="#como-funciona">
                  Ver como funciona
                </a>
              </div>
            </div>
            <ProductGlimpse />
          </div>
        </section>

        <section className="landing-section" id="como-funciona" aria-labelledby="steps-title">
          <div className="landing-container">
            <h2 id="steps-title" className="landing-section-title">
              Da ideia à equipa em três passos.
            </h2>
            <ol className="steps">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing-section landing-section--muted" id="funcionalidades" aria-labelledby="features-title">
          <div className="landing-container features-layout">
            <div className="features-intro">
              <h2 id="features-title" className="landing-section-title">
                Menos procura em grupos dispersos. Mais tempo a construir.
              </h2>
              <p className="muted">
                Tudo o que precisas para formar uma equipa equilibrada está num só sítio, do perfil à
                primeira conversa.
              </p>
            </div>
            <ul className="feature-list">
              {FEATURES.map((feature) => (
                <li key={feature.title}>
                  <Icon name={feature.icon} size={22} strokeWidth={1.5} />
                  <div>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-section" id="faq" aria-labelledby="faq-title">
          <div className="landing-container faq-layout">
            <h2 id="faq-title" className="landing-section-title">
              Perguntas frequentes
            </h2>
            <div className="faq-list">
              {FAQS.map((faq) => (
                <details key={faq.question}>
                  <summary>
                    {faq.question}
                    <Icon name="plus" size={18} />
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-cta" aria-labelledby="cta-title">
          <div className="landing-container landing-cta-inner">
            <h2 id="cta-title">O próximo projeto pode começar hoje.</h2>
            <Link className="button-primary landing-button" to="/registar">
              Criar o meu perfil
              <Icon name="arrowRight" size={18} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <BrandMark withName size={24} />
          <p>Projeto académico · SIR 2026/27</p>
          <nav aria-label="Conta">
            <Link to="/login">Entrar</Link>
            <Link to="/registar">Criar conta</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
