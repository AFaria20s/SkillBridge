import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getUnreadCount } from '../api/notifications.js'
import { useAuth } from '../hooks/useAuth.js'
import Avatar from './Avatar.jsx'
import BrandMark from './BrandMark.jsx'
import ConnectionBanner from './ConnectionBanner.jsx'
import Icon from './Icon.jsx'
import NotificationBell from './NotificationBell.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import './app-layout.css'

const NAV_ITEMS = [
  { to: '/app', label: 'Início', icon: 'home', end: true },
  { to: '/app/projetos', label: 'Projetos', icon: 'projects' },
  { to: '/app/chat', label: 'Chat', icon: 'chat' },
  { to: '/app/notificacoes', label: 'Notificações', icon: 'bell' },
  { to: '/app/perfil', label: 'Perfil', icon: 'user' },
]

const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter((item) => item.to !== '/app/notificacoes')

function navLinkClass(base) {
  return ({ isActive }) => `${base}${isActive ? ` ${base}--active` : ''}`
}

// lista de navegação partilhada pela sidebar (desktop) e pelo drawer (telemóvel)
function NavList({ unreadCount, onNavigate }) {
  return (
    <ul className="app-nav-list">
      {NAV_ITEMS.map((item) => (
        <li key={item.to}>
          <NavLink to={item.to} end={item.end} className={navLinkClass('app-nav-link')} onClick={onNavigate}>
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.icon === 'bell' && unreadCount > 0 ? (
              <span className="app-nav-count" aria-label={`${unreadCount} por ler`}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

export function AppLayout() {
  const { user, token, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const toggleRef = useRef(null)
  const drawerRef = useRef(null)

  // vai buscar ao servidor o número de notificações por ler; se falhar mantém o último valor
  const refreshUnreadCount = useCallback(() => {
    getUnreadCount(token)
      .then((payload) => setUnreadCount(payload.count))
      .catch(() => {})
  }, [token])

  // atualiza o contador do sino sempre que se muda de página
  useEffect(() => {
    refreshUnreadCount()
  }, [refreshUnreadCount, location.pathname])

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false)
  }, [])

  // drawer aberto: Escape fecha, o foco entra no drawer, a página por trás não faz scroll
  // e, ao fechar, o foco volta ao botão do menu
  useEffect(() => {
    if (!isDrawerOpen) {
      return undefined
    }

    const toggle = toggleRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.querySelector('a, button')?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closeDrawer()
      }
    }

    // ao passar para desktop o drawer deixa de existir: fecha-o
    const desktopQuery = window.matchMedia?.('(min-width: 960px)')

    document.addEventListener('keydown', handleKeyDown)
    desktopQuery?.addEventListener('change', closeDrawer)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      desktopQuery?.removeEventListener('change', closeDrawer)
      document.body.style.overflow = previousOverflow
      toggle?.focus()
    }
  }, [isDrawerOpen, closeDrawer])

  function handleSignOut() {
    closeDrawer()
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Navegação principal">
        <Link to="/app" className="app-sidebar-brand">
          <BrandMark withName />
        </Link>
        <nav aria-label="Secções">
          <NavList unreadCount={unreadCount} />
        </nav>
        <div className="app-sidebar-footer">
          <ThemeToggle />
          <Link to="/app/perfil" className="app-sidebar-user">
            <Avatar name={user?.name} size="sm" />
            <span>
              <strong>{user?.name}</strong>
              <small>{user?.course || 'Ver perfil'}</small>
            </span>
          </Link>
          <button type="button" className="app-signout" onClick={handleSignOut}>
            <Icon name="logout" />
            Sair
          </button>
        </div>
      </aside>

      <div className="app-main" inert={isDrawerOpen ? true : undefined}>
        <header className="app-topbar">
          <button
            ref={toggleRef}
            type="button"
            className="icon-button app-topbar-toggle"
            aria-expanded={isDrawerOpen}
            aria-controls="app-drawer"
            aria-label="Abrir menu"
            onClick={() => setIsDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>

          <Link to="/app" className="app-topbar-brand" aria-label="SkillBridge, início">
            <BrandMark size={26} withName />
          </Link>

          <div className="app-topbar-actions">
            <NotificationBell count={unreadCount} />
            <Link to="/app/perfil" className="app-topbar-avatar" aria-label="Ver o meu perfil">
              <Avatar name={user?.name} size="sm" />
            </Link>
          </div>
        </header>

        <ConnectionBanner />

        <main className="app-content" id="conteudo">
          {/* as páginas podem pedir para atualizar o contador do sino */}
          <Outlet context={{ refreshUnreadCount }} />
        </main>

        <nav className="app-bottom-nav" aria-label="Navegação rápida">
          {BOTTOM_NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass('app-bottom-link')}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {isDrawerOpen ? (
        <div className="app-drawer-root">
          <div className="app-drawer-backdrop" aria-hidden="true" onClick={closeDrawer} />
          <div
            ref={drawerRef}
            className="app-drawer"
            id="app-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div className="app-drawer-header">
              <BrandMark withName />
              <button type="button" className="icon-button" aria-label="Fechar menu" onClick={closeDrawer}>
                <Icon name="close" />
              </button>
            </div>
            <nav aria-label="Secções">
              <NavList unreadCount={unreadCount} onNavigate={closeDrawer} />
            </nav>
            <div className="app-drawer-footer">
              <ThemeToggle />
              <button type="button" className="app-signout" onClick={handleSignOut}>
                <Icon name="logout" />
                Sair
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default AppLayout
