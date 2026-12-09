// blocos de carregamento com a forma do conteúdo que vai aparecer

export function Skeleton({ width, height, className = '' }) {
  const style = {}

  if (width) {
    style['--skeleton-w'] = typeof width === 'number' ? `${width}px` : width
  }

  if (height) {
    style['--skeleton-h'] = typeof height === 'number' ? `${height}px` : height
  }

  return <span className={`skeleton${className ? ` ${className}` : ''}`} style={style} aria-hidden="true" />
}

// lista de cartões fantasma; o rótulo é anunciado aos leitores de ecrã
export function SkeletonList({ count = 3, label = 'A carregar…', variant = 'card', className = '' }) {
  return (
    <div className={`skeleton-list skeleton-list--${variant}${className ? ` ${className}` : ''}`} role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="card skeleton-card" aria-hidden="true">
          <Skeleton width="55%" height={18} />
          <Skeleton width="90%" />
          <Skeleton width="70%" />
          {variant === 'card' ? (
            <div className="skeleton-row">
              <Skeleton width={64} height={22} />
              <Skeleton width={80} height={22} />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export default Skeleton
