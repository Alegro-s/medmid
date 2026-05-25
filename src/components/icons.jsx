const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function IconDashboard({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="3" y="3" width="8" height="8" rx="2" {...stroke} />
      <rect x="13" y="3" width="8" height="5" rx="2" {...stroke} />
      <rect x="13" y="10" width="8" height="11" rx="2" {...stroke} />
      <rect x="3" y="13" width="8" height="8" rx="2" {...stroke} />
    </svg>
  )
}

export function IconStaff({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="9" cy="8" r="3" {...stroke} />
      <circle cx="17" cy="9" r="2.5" {...stroke} />
      <path d="M4 19c0-2.5 2.5-4 5-4s5 1.5 5 4M14 19c0-1.8 1.5-3 3-3" {...stroke} />
    </svg>
  )
}

export function IconWorkload({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M5 18V10M10 18V6M15 18V12M20 18V8" {...stroke} />
    </svg>
  )
}

export function IconReports({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M6 4h12v16H6z" {...stroke} />
      <path d="M9 9h6M9 13h6M9 17h4" {...stroke} />
    </svg>
  )
}

export function IconInstitution({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M4 21V10l8-5 8 5v11" {...stroke} />
      <path d="M9 21v-6h6v6" {...stroke} />
    </svg>
  )
}

export function IconAdmin({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="8" r="3.5" {...stroke} />
      <path d="M5 20c1-3 4-5 7-5s6 2 7 5" {...stroke} />
    </svg>
  )
}

export function IconBell({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 22a2 2 0 002-2H10a2 2 0 002 2z" {...stroke} />
      <path d="M6 9a6 6 0 1112 0c0 7 3 7 3 7H3s3 0 3-7" {...stroke} />
    </svg>
  )
}

export function IconProfile({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="8" r="3.5" {...stroke} />
      <path d="M5 19c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5" {...stroke} />
    </svg>
  )
}

export function IconLogout({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M10 7V5a2 2 0 012-2h7v16h-7a2 2 0 01-2-2v-2" {...stroke} />
      <path d="M14 12H4m0 0l3-3M4 12l3 3" {...stroke} />
    </svg>
  )
}

export function IconShare({ size = 18, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4" {...stroke} />
    </svg>
  )
}

export function IconMail({ size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" {...stroke} />
      <path d="M3 7l9 6 9-6" {...stroke} />
    </svg>
  )
}

export function IconPhone({ size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M6.5 4h3l1.5 4-2 1.5a11 11 0 005 5L17 12.5l4 1.5v3a2 2 0 01-2 2A14 14 0 014 6.5a2 2 0 012-2.5z"
        {...stroke}
      />
    </svg>
  )
}

export function IconHospital({ size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 4v16M4 12h16" {...stroke} />
      <rect x="6" y="6" width="12" height="12" rx="2" {...stroke} />
    </svg>
  )
}

export function IconMenu({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h16" {...stroke} />
    </svg>
  )
}

export function IconChevron({ size = 18, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M9 6l6 6-6 6" {...stroke} />
    </svg>
  )
}

export function IconSettings({ size = 22, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="3" {...stroke} />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        {...stroke}
      />
    </svg>
  )
}
