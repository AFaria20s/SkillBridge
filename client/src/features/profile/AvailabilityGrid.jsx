import { AVAILABILITY_DAYS, AVAILABILITY_PERIODS, hasSlot } from './profileUtils.js'

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

// sem onToggle a grelha é só de leitura
export function AvailabilityGrid({ availability, onToggle }) {
  return (
    <div className="availability-grid" role="group" aria-label="Disponibilidade semanal">
      <span className="availability-corner">Hora</span>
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
            const content = isSelected ? <CheckIcon /> : <span aria-hidden="true">·</span>

            if (!onToggle) {
              return (
                <span
                  key={day.value}
                  role="img"
                  className={`availability-cell availability-cell--readonly${isSelected ? ' availability-cell--selected' : ''}`}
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
                className={`availability-cell${isSelected ? ' availability-cell--selected' : ''}`}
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
