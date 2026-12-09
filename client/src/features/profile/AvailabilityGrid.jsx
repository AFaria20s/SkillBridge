import Icon from '../../components/Icon.jsx'
import { AVAILABILITY_DAYS, AVAILABILITY_PERIODS, hasSlot } from './profileUtils.js'

// sem onToggle a grelha é só de leitura
export function AvailabilityGrid({ availability, onToggle }) {
  return (
    <div className="availability-grid" role="group" aria-label="Disponibilidade semanal">
      <span className="availability-corner" aria-hidden="true" />
      {AVAILABILITY_DAYS.map((day) => (
        <span key={day.value} className="availability-day">
          {day.label}
        </span>
      ))}

      {AVAILABILITY_PERIODS.map((period) => (
        <div key={period.value} className="availability-row">
          <span className="availability-period">
            {period.label}
            <small>{period.hours}</small>
          </span>
          {AVAILABILITY_DAYS.map((day) => {
            const isSelected = hasSlot(availability, day.value, period.value)
            const content = isSelected ? <Icon name="check" size={18} strokeWidth={2.5} /> : null
            const className = `availability-cell${isSelected ? ' availability-cell--selected' : ''}`

            if (!onToggle) {
              return (
                <span
                  key={day.value}
                  role="img"
                  className={`${className} availability-cell--readonly`}
                  aria-label={`${period.label} de ${day.name}: ${isSelected ? 'disponível' : 'indisponível'}`}
                >
                  {content}
                </span>
              )
            }

            return (
              <button
                key={day.value}
                type="button"
                className={className}
                aria-pressed={isSelected}
                aria-label={`${period.label} de ${day.name}`}
                onClick={() => onToggle(day.value, period.value)}
              >
                {content}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export default AvailabilityGrid
