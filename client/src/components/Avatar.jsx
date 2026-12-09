import { getInitials } from '../utils/initials.js'

// avatar com as iniciais; size: 'sm' (32px), 'md' (36px) ou 'lg' (64px)
export function Avatar({ name, size = 'md', className = '' }) {
  const sizeClass = size === 'md' ? '' : ` avatar--${size}`

  return (
    <span className={`avatar${sizeClass}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  )
}

export default Avatar
