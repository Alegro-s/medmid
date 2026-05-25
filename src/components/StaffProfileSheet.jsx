import { useEffect, useState } from 'react'
import { shareColleagueCard } from '../lib/share'
import { IconMail, IconPhone, IconHospital, IconShare } from './icons'

function avatarUrl(name, email) {
  const seed = encodeURIComponent(name || email || 'user')
  return `https://ui-avatars.com/api/?name=${seed}&background=4285F4&color=fff&size=160&bold=true`
}

function kpiColor(pct) {
  if (pct >= 85) return 'var(--google-red)'
  if (pct >= 60) return 'var(--google-yellow)'
  return 'var(--google-green)'
}

function KpiRing({ value, label }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0))
  return (
    <div className="staff-kpi-ring" style={{ '--kpi-pct': pct, '--kpi-color': kpiColor(pct) }}>
      <div className="staff-kpi-ring-inner">
        <span className="staff-kpi-ring-val">{pct.toFixed(0)}%</span>
        <span className="staff-kpi-ring-lbl">{label}</span>
      </div>
    </div>
  )
}

export default function StaffProfileSheet({ staff, onClose }) {
  const [shareMsg, setShareMsg] = useState('')

  useEffect(() => {
    if (!staff) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [staff, onClose])

  if (!staff) return null

  const onShare = async () => {
    const r = await shareColleagueCard(staff)
    if (r.aborted) return
    setShareMsg(r.method === 'share' ? 'Отправлено' : 'Скопировано в буфер')
    setTimeout(() => setShareMsg(''), 2000)
  }

  return (
    <div className="staff-sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="staff-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="staff-sheet-handle" aria-hidden="true" />

        <header className="staff-sheet-header">
          <img
            src={staff.avatar_url || avatarUrl(staff.full_name, staff.contact_email)}
            alt=""
            className="staff-sheet-avatar"
          />
          <div className="staff-sheet-head-text">
            <h2 id="staff-sheet-title" className="staff-sheet-name">
              {staff.full_name || 'Без имени'}
            </h2>
            <p className="staff-sheet-spec">{staff.specialization || 'Врач'}</p>
            {staff.organization_name && (
              <p className="staff-sheet-dept">
                <IconHospital size={14} />
                <span>{staff.organization_name}</span>
              </p>
            )}
          </div>
          <button type="button" className="staff-sheet-close" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </header>

        <div className="staff-sheet-metrics">
          <KpiRing value={staff.kpi} label="KPI" />
          <div className="staff-metric-card">
            <span className="staff-metric-val">{staff.patients_count ?? 0}</span>
            <span className="staff-metric-lbl">Пациентов</span>
          </div>
          <div className="staff-metric-card">
            <span className="staff-metric-val">{staff.appointments_today ?? 0}</span>
            <span className="staff-metric-lbl">Записей сегодня</span>
          </div>
          {staff.records_14d != null && (
            <div className="staff-metric-card staff-metric-muted">
              <span className="staff-metric-val">{staff.records_14d}</span>
              <span className="staff-metric-lbl">Дней в отчёте</span>
            </div>
          )}
        </div>

        <section className="staff-sheet-section">
          <h3 className="staff-sheet-section-title">Контакты</h3>
          <div className="staff-contact-grid">
            <a
              className={`staff-contact-card ${staff.contact_email ? '' : 'staff-contact-card-disabled'}`}
              href={staff.contact_email ? `mailto:${staff.contact_email}` : undefined}
            >
              <span className="staff-contact-icon">
                <IconMail size={20} />
              </span>
              <span className="staff-contact-lbl">Почта</span>
              <span className="staff-contact-val">{staff.contact_email || '—'}</span>
            </a>
            <a
              className={`staff-contact-card ${staff.contact_phone ? '' : 'staff-contact-card-disabled'}`}
              href={staff.contact_phone ? `tel:${staff.contact_phone}` : undefined}
            >
              <span className="staff-contact-icon">
                <IconPhone size={20} />
              </span>
              <span className="staff-contact-lbl">Телефон</span>
              <span className="staff-contact-val">{staff.contact_phone || '—'}</span>
            </a>
          </div>
        </section>

        <footer className="staff-sheet-footer">
          <button type="button" className="btn-primary btn-block" onClick={onShare}>
            <IconShare size={18} />
            Поделиться карточкой
          </button>
          {shareMsg && <p className="staff-sheet-msg">{shareMsg}</p>}
        </footer>
      </div>
    </div>
  )
}
