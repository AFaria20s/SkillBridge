import { Link } from 'react-router-dom'

// sino da barra de topo com o número de notificações por ler
export function NotificationBell({ count }) {
  let label = 'Notificações'

  if (count > 0) {
    label = `Notificações, ${count} por ler`
  }

  return (
    <Link to="/app/notificacoes" className="app-bell" aria-label={label}>
      <svg
        className="app-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>

      {count > 0 ? <span className="app-bell-count">{count > 9 ? '9+' : count}</span> : null}
    </Link>
  )
}

export default NotificationBell
