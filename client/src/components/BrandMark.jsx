// símbolo SkillBridge (três losangos); as cores seguem o tema através de CSS
export function BrandMark({ size = 28, withName = false, className = '' }) {
  return (
    <span className={`brand${className ? ` ${className}` : ''}`}>
      <svg
        className="brand-mark"
        width={size}
        height={Math.round((size * 57) / 106)}
        viewBox="7 13 106 57"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="none" strokeLinejoin="round" strokeWidth="11">
          <path d="m35 19 22 22-22 22-22-22z" className="brand-mark-a" />
          <path d="m60 19 22 22-22 22-22-22z" className="brand-mark-b" />
          <path d="m85 19 22 22-22 22-22-22z" className="brand-mark-c" />
        </g>
      </svg>
      {withName ? <span className="brand-name">SkillBridge</span> : <span className="sr-only">SkillBridge</span>}
    </span>
  )
}

export default BrandMark
