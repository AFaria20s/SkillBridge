import Icon from './Icon.jsx'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'

// faixa discreta que aparece quando o browser perde a ligação à internet
export function ConnectionBanner() {
  const isOnline = useOnlineStatus()

  if (isOnline) {
    return null
  }

  return (
    <div className="banner connection-banner" role="status">
      <Icon name="wifiOff" />
      <span>Estás sem ligação. Vamos tentar de novo quando a internet voltar.</span>
    </div>
  )
}

export default ConnectionBanner
