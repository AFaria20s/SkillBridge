import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import '../components/app-layout.css'

const DRAWER_ITEMS = [
  { to: '/app', label: 'Início', end: true },
  { to: '/app/projetos', label: 'Projetos' },
  { to: '/app/perfil', label: 'Perfil' },
  { to: '/app/equipas', label: 'Equipas' },
  { to: '/app/chat', label: 'Chat' },
]

const BOTTOM_NAV_ITEMS = [
  { to: '/app/perfil', label: 'Perfil', icon: 'user' },
  { to: '/app/equipas', label: 'Equipas', icon: 'users' },
  { to: '/app/chat', label: 'Chat', icon: 'chat' },
]

const BOTTOM_ICONS = {
  user: IconUser,
  users: IconUsers,
  chat: IconChat,
  logout: IconLogOut,
}

function IconUser() {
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
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function IconUsers() {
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
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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

function IconLogOut() {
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
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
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
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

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
        <Outlet />
      </main>

      <nav className="app-bottom-nav" aria-label="Navegação principal">
        {BOTTOM_NAV_ITEMS.map(({ to, label, icon }) => {
          const Icon = BOTTOM_ICONS[icon]

          return (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `app-bottom-link${isActive ? ' app-bottom-link--active' : ''}`
              }
            >
              <Icon />
              <span>{label}</span>
            </NavLink>
          )
        })}

        <button type="button" className="app-bottom-link" onClick={handleSignOut}>
          <IconLogOut />
          <span>Sair</span>
        </button>
      </nav>
    </div>
  )
}

export default AppLayout
