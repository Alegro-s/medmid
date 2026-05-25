export default function BrandMark({ variant = 'sidebar', className = '' }) {
  const subtitle =
    variant === 'topbar'
      ? 'Загруженность'
      : variant === 'auth'
        ? 'CRM · загруженность врачей'
        : 'CRM'

  return (
    <div className={`brand-mark brand-mark--${variant} ${className}`.trim()}>
      <div className="brand-mark-icon" aria-hidden>
        M
      </div>
      <div className="brand-mark-text">
        <span className="brand-mark-name">MedMid</span>
        <span className="brand-mark-sub">{subtitle}</span>
      </div>
    </div>
  )
}
