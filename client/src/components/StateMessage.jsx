import Icon from './Icon.jsx'

const VARIANTS = {
  empty: { icon: 'inbox', role: undefined },
  error: { icon: 'alert', role: 'alert' },
  offline: { icon: 'wifiOff', role: 'alert' },
}

// estado vazio, de erro ou sem ligação, com ícone, título, texto e ações opcionais
export function StateMessage({ variant = 'empty', icon, title, children, actions, inline = false }) {
  const config = VARIANTS[variant] ?? VARIANTS.empty

  return (
    <div
      className={`state state--${variant}${inline ? ' state--inline' : ''}`}
      role={config.role}
    >
      {!inline ? (
        <span className="state-icon">
          <Icon name={icon ?? config.icon} strokeWidth={1.5} />
        </span>
      ) : null}
      {title ? <p className="state-title">{title}</p> : null}
      {children ? <div className="state-text">{children}</div> : null}
      {actions ? <div className="state-actions">{actions}</div> : null}
    </div>
  )
}

export default StateMessage
