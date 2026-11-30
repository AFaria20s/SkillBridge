import { Link } from 'react-router-dom'
import './landing.css'

const features = [
  {
    icon: 'spark',
    title: 'Encontra pessoas compatíveis',
    text: 'Descobre colegas com as competências de que o teu projeto precisa, sem depender de grupos dispersos.',
  },
  {
    icon: 'clock',
    title: 'Poupa tempo a organizar',
    text: 'Centraliza propostas, perfis e convites num só lugar para começar a trabalhar mais depressa.',
  },
  {
    icon: 'users',
    title: 'Monta uma equipa equilibrada',
    text: 'Vê o que cada pessoa sabe fazer e reúne perspetivas diferentes para um trabalho mais forte.',
  },
  {
    icon: 'message',
    title: 'Mantém tudo alinhado',
    text: 'Acompanha a tua equipa e os teus projetos sem perder informação importante entre conversas.',
  },
]

const faqs = [
  {
    question: 'O SkillBridge é gratuito?',
    answer: 'Sim. Podes criar uma conta, completar o perfil e explorar projetos sem custos.',
  },
  {
    question: 'Tenho de ter experiência para participar?',
    answer: 'Não. Há espaço para diferentes níveis de experiência. O importante é mostrares o que gostavas de aprender e a tua disponibilidade.',
  },
  {
    question: 'Posso criar um projeto para a minha cadeira?',
    answer: 'Claro. Publica a ideia, indica as competências que procuras e começa a receber candidaturas de colegas.',
  },
  {
    question: 'Como sei se uma equipa é adequada para mim?',
    answer: 'Antes de aceitar um convite podes consultar a descrição do projeto e os perfis dos membros, para tomares uma decisão informada.',
  },
]

function BrandMark() {
  return (
    <span className="landing-brand-mark" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  )
}

function Icon({ name }) {
  const paths = {
    spark: <><path d="m12 3-1.8 5.2L5 10l5.2 1.8L12 17l1.8-5.2L19 10l-5.2-1.8L12 3Z" /><path d="m19 16-.7 2.3L16 19l2.3.7L19 22l.7-2.3L22 19l-2.3-.7L19 16Z" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
    users: <><path d="M16 20v-1.4a4.6 4.6 0 0 0-4.6-4.6H7.6A4.6 4.6 0 0 0 3 18.6V20" /><circle cx="9.5" cy="7.5" r="3.5" /><path d="M17 4.4a3.5 3.5 0 0 1 0 6.6M21 20v-1.4a4.6 4.6 0 0 0-2.8-4.2" /></>,
    message: <><path d="M20.5 11.5a7.7 7.7 0 0 1-8 7.5 8.8 8.8 0 0 1-3.2-.6L4 20l1.6-4.3A7.2 7.2 0 0 1 4.5 12a7.7 7.7 0 0 1 8-7.5 7.7 7.7 0 0 1 8 7Z" /><path d="M8.5 12h.01M12.5 12h.01M16.5 12h.01" /></>,
    check: <path d="m5 12 4.2 4.2L19 6.8" />,
    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function ProductPreview() {
  return (
    <div className="product-preview" aria-label="Pré-visualização de um projeto no SkillBridge">
      <div className="preview-topbar">
        <span className="preview-dots"><i /><i /><i /></span>
        <span>skillbridge.pt</span>
      </div>
      <div className="preview-body">
        <div className="preview-sidebar">
          <b>SB</b><span /><span /><span /><span />
        </div>
        <div className="preview-main">
          <div className="preview-heading"><span /><i /></div>
          <div className="preview-project">
            <div className="preview-project-top"><span className="preview-project-icon">⌁</span><span className="preview-status">A recrutar</span></div>
            <strong>EcoTrack</strong>
            <p>Plataforma para hábitos mais sustentáveis no campus.</p>
            <div className="preview-tags"><span>Design</span><span>React</span></div>
            <div className="preview-members"><i>MC</i><i>RA</i><i>+2</i><button>Ver projeto</button></div>
          </div>
          <div className="preview-list"><span /><span /><span /></div>
        </div>
      </div>
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <a className="landing-brand" href="#top" aria-label="SkillBridge, início">
          <BrandMark />
          <span>SkillBridge</span>
        </a>
        <nav className="landing-nav" aria-label="Navegação principal">
          <a href="#como-funciona">Como funciona</a>
          <a href="#recursos">Funcionalidades</a>
          <a href="#faq">FAQ</a>
        </nav>
        <Link className="landing-login" to="/login">Entrar</Link>
      </header>

      <main id="top">
        <section className="landing-hero">
          <div className="landing-container hero-grid">
            <div className="hero-copy">
              <p className="landing-eyebrow"><span /> Uma plataforma para estudantes</p>
              <h1>Encontra a equipa certa para o teu próximo projeto.</h1>
              <p className="hero-lead">O SkillBridge junta estudantes que procuram colegas, competências e projetos para transformar boas ideias em trabalho feito.</p>
              <div className="hero-actions">
                <Link className="landing-button landing-button--primary" to="/registar">Criar o meu perfil <Icon name="arrow" /></Link>
                <a className="landing-text-action" href="#como-funciona">Ver como funciona <Icon name="arrow" /></a>
              </div>
              <div className="hero-reassurance"><Icon name="check" /> Grátis para começar e simples de usar.</div>
            </div>
            <div className="hero-visual">
              <ProductPreview />
            </div>
          </div>
        </section>

        <section className="landing-proof" aria-label="Benefícios">
          <div className="landing-container proof-grid">
            <p><strong>Publica projetos</strong><span>e explica de que ajuda precisas</span></p>
            <p><strong>Encontra colegas</strong><span>com interesses compatíveis</span></p>
            <p><strong>Cria equipas</strong><span>sem perder tempo em grupos dispersos</span></p>
          </div>
        </section>

        <section className="landing-section" id="recursos">
          <div className="landing-container">
            <div className="section-heading"><p className="section-label">Tudo para começares</p><h2>Menos procura. Mais progresso.</h2><p>O SkillBridge simplifica os primeiros passos para encontrares a equipa certa e avançar com confiança.</p></div>
            <div className="feature-grid">
              {features.map((feature) => <article className="feature-card" key={feature.title}><span className="feature-icon"><Icon name={feature.icon} /></span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}
            </div>
          </div>
        </section>

        <section className="landing-section landing-section--tint" id="como-funciona">
          <div className="landing-container process-layout">
            <div className="section-heading"><p className="section-label">Simples desde o início</p><h2>Da ideia à equipa em três passos.</h2><p>Sem processos confusos nem dezenas de mensagens para organizar.</p></div>
            <ol className="process-list">
              <li><span>01</span><div><h3>Cria o teu perfil</h3><p>Conta o que sabes fazer, o que procuras aprender e quando estás disponível.</p></div></li>
              <li><span>02</span><div><h3>Explora ou publica</h3><p>Encontra projetos que te inspiram ou lança a tua própria ideia.</p></div></li>
              <li><span>03</span><div><h3>Constrói em conjunto</h3><p>Conhece a equipa, aceita o convite e começa a dar forma ao projeto.</p></div></li>
            </ol>
          </div>
        </section>

        <section className="landing-section">
          <div className="landing-container showcase-layout">
            <div className="showcase-preview"><ProductPreview /></div>
            <div className="showcase-copy"><p className="section-label">Projetos com pessoas certas</p><h2>Uma visão clara antes de dizeres “sim”.</h2><p>Vê rapidamente os objetivos de cada projeto, as competências que faltam e quem já faz parte da equipa.</p><ul><li><Icon name="check" /> Perfis e competências num só olhar</li><li><Icon name="check" /> Projetos abertos a novas perspetivas</li><li><Icon name="check" /> Convites simples de gerir</li></ul><Link className="landing-text-action" to="/registar">Começar agora <Icon name="arrow" /></Link></div>
          </div>
        </section>

        <section className="landing-section landing-section--cases">
          <div className="landing-container">
            <div className="section-heading section-heading--center"><p className="section-label">Pensado para o teu percurso</p><h2>Onde uma boa equipa faz a diferença.</h2></div>
            <div className="case-grid">
              <article><span className="case-number">01</span><h3>Trabalhos de grupo</h3><p>Forma uma equipa onde cada pessoa acrescenta uma competência essencial.</p></article>
              <article><span className="case-number">02</span><h3>Hackathons e desafios</h3><p>Encontra rapidamente pessoas para transformar uma ideia num protótipo em pouco tempo.</p></article>
              <article><span className="case-number">03</span><h3>Projetos de portefólio</h3><p>Colabora fora das cadeiras e cria algo concreto para mostrar o que sabes fazer.</p></article>
            </div>
          </div>
        </section>

        <section className="landing-section landing-section--faq" id="faq">
          <div className="landing-container faq-layout">
            <div className="section-heading"><p className="section-label">Perguntas frequentes</p><h2>Ficaste com alguma dúvida?</h2><p>Se não encontrares a resposta, entra em contacto connosco.</p><a href="mailto:ola@skillbridge.pt" className="landing-text-action">Falar connosco <Icon name="arrow" /></a></div>
            <div className="faq-list">
              {faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span>+</span></summary><p>{faq.answer}</p></details>)}
            </div>
          </div>
        </section>

        <section className="landing-cta">
          <div className="landing-container"><div><p className="section-label">O próximo projeto pode começar hoje</p><h2>Encontra colegas para tirar a tua ideia do papel.</h2><p>Cria o teu perfil e começa a explorar projetos.</p></div><Link className="landing-button landing-button--light" to="/registar">Criar o meu perfil <Icon name="arrow" /></Link></div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container footer-top"><div><a className="landing-brand" href="#top"><BrandMark /><span>SkillBridge</span></a><p>O ponto de encontro entre talento, ideias e equipas.</p></div><div className="footer-links"><div><b>Plataforma</b><Link to="/registar">Criar conta</Link><Link to="/login">Entrar</Link><a href="#como-funciona">Como funciona</a></div><div><b>Sobre</b><a href="mailto:ola@skillbridge.pt">Contactos</a><a href="#faq">FAQ</a><a href="#recursos">Funcionalidades</a></div><div><b>Segue-nos</b><a href="#top" aria-label="Instagram">Instagram</a><a href="#top" aria-label="LinkedIn">LinkedIn</a></div></div></div>
        <div className="landing-container footer-bottom"><span>© {new Date().getFullYear()} SkillBridge</span><div><a href="#top">Privacidade</a><a href="#top">Termos</a></div></div>
      </footer>
    </div>
  )
}

export default LandingPage
