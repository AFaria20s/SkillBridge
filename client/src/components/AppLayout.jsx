import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getUnreadCount } from '../api/notifications.js'
import { useAuth } from '../hooks/useAuth.js'
import NotificationBell from './NotificationBell.jsx'
import '../components/app-layout.css'

const DRAWER_ITEMS = [
  { to: '/app', label: 'Início', end: true },
  { to: '/app/projetos', label: 'Projetos' },
  { to: '/app/perfil', label: 'Perfil' },
  { to: '/app/chat', label: 'Chat' },
  { to: '/app/notificacoes', label: 'Notificações' },
]

const BOTTOM_NAV_ITEMS = [
  { to: '/app/projetos', label: 'Projetos', icon: 'projects' },
  { to: '/app', label: 'Início', icon: 'home', isHome: true, end: true },
  { to: '/app/chat', label: 'Chat', icon: 'chat' },
]

const BOTTOM_ICONS = {
  projects: IconProjects,
  home: IconHome,
  chat: IconChat,
}

function IconProjects() {
  return (
    <svg
      className="app-bottom-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4l1.7 2h7.3A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-10Z" />
      <path d="M8 13h8M8 16h5" />
    </svg>
  )
}

function IconHome() {
  return (
    <svg
      className="app-bottom-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3.5 10 8.5-7 8.5 7v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V10Z" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  )
}

function IconChat() {
  return (
    <svg
      className="app-bottom-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function AppLayout() {
  const { user, token, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  // vai buscar ao servidor o número de notificações por ler
  const refreshUnreadCount = useCallback(() => {
    getUnreadCount(token)
      .then((payload) => setUnreadCount(payload.count))
      .catch(() => setUnreadCount(0))
  }, [token])

  // atualiza o contador do sino sempre que se muda de página
  useEffect(() => {
    refreshUnreadCount()
  }, [refreshUnreadCount, location.pathname])

  const initials = getInitials(user?.name)

  function closeDrawer() {
    setIsDrawerOpen(false)
  }

  function handleSignOut() {
    signOut()
    closeDrawer()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <button
          type="button"
          className="app-topbar-toggle"
          aria-expanded={isDrawerOpen}
          aria-controls="app-drawer"
          aria-label={isDrawerOpen ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setIsDrawerOpen((open) => !open)}
        >
          <svg
            className="app-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <line x1="3" x2="21" y1="6" y2="6" />
            <line x1="3" x2="21" y1="12" y2="12" />
            <line x1="3" x2="21" y1="18" y2="18" />
          </svg>
        </button>

        <div className="app-topbar-actions">
          <NotificationBell count={unreadCount} />

          <button
            type="button"
            className="app-avatar"
            onClick={() => {
              closeDrawer()
              navigate('/app/perfil')
            }}
            aria-label="Ver perfil"
          >
            {initials}
          </button>
        </div>
      </header>

      {isDrawerOpen ? (
        <div className="app-drawer-root">
          <button
            type="button"
            className="app-drawer-backdrop"
            aria-label="Fechar menu"
            onClick={closeDrawer}
          />
          <div className="app-drawer" id="app-drawer">
            <nav className="app-drawer-nav" aria-label="Navegação principal">
              {DRAWER_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `app-drawer-link${isActive ? ' app-drawer-link--active' : ''}`
                  }
                  onClick={closeDrawer}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <button type="button" className="app-drawer-signout" onClick={handleSignOut}>
              Sair
            </button>
          </div>
        </div>
      ) : null}

      <main className="app-content">
        {/* as páginas podem pedir para atualizar o contador do sino */}
        <Outlet context={{ refreshUnreadCount }} />
      </main>

      <nav className="app-bottom-nav" aria-label="Navegação principal">
        {BOTTOM_NAV_ITEMS.map(({ to, label, icon, isHome, end }) => {
          const Icon = BOTTOM_ICONS[icon]

          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `app-bottom-link${isHome ? ' app-bottom-link--home' : ''}${isActive ? ' app-bottom-link--active' : ''}`
              }
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default AppLayout
