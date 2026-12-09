import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

// sino da barra de topo com o número de notificações por ler
export function NotificationBell({ count }) {
  const label = count > 0 ? `Notificações, ${count} por ler` : 'Notificações'

  return (
    <Link to="/app/notificacoes" className="icon-button app-bell" aria-label={label}>
      <Icon name="bell" />
      {count > 0 ? (
        <span className="app-bell-count" aria-hidden="true">
          {count > 9 ? '9+' : count}
        </span>
      ) : null}
    </Link>
  )
}

export default NotificationBell
