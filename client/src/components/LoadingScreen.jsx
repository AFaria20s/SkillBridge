export function LoadingScreen() {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>A carregar a tua sessão…</span>
    </div>
  )
}

export default LoadingScreen
