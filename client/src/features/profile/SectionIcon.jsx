function SectionIcon({ children }) {
  return (
    <span className="profile-section-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  )
}

export function SkillsIcon() {
  return (
    <SectionIcon>
      <path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3Z" />
      <path d="M9.5 21h5" />
    </SectionIcon>
  )
}

export function CalendarIcon() {
  return (
    <SectionIcon>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </SectionIcon>
  )
}
