import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useRole } from '../../lib/RoleContext'
import { ROLE_LABELS } from '../../lib/roles'
import { USER_GUIDE_SECTIONS, APP_VERSION } from '../../content/userGuide'
import { IconProfile, IconLogout, IconChevron } from '../../components/icons'

export default function SettingsPage() {
  const navigate = useNavigate()
  const { role, profile } = useRole()
  const [openId, setOpenId] = useState('')

  const displayName = profile?.full_name || 'Пользователь'
  const email = profile?.contact_email || ''

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/auth')
  }

  const resetTour = () => {
    localStorage.removeItem('medmid_welcome_seen_v1')
    window.location.reload()
  }

  return (
    <div className="settings-page">
      <h1 className="page-title-bar">Настройки</h1>
      <p className="page-subtitle-bar">Версия {APP_VERSION}</p>

      <section className="settings-list app-surface">
        <div className="settings-list-header">
          <span className="settings-list-name">{displayName}</span>
          <span className="settings-list-meta">{ROLE_LABELS[role] || role}</span>
          {email && <span className="settings-list-meta">{email}</span>}
        </div>

        <Link to="/profile" className="settings-list-item">
          <span>Мой профиль</span>
          <IconChevron size={18} />
        </Link>
        <button type="button" className="settings-list-item settings-list-item-btn" onClick={logout}>
          <span className="settings-list-danger">Выйти</span>
          <IconLogout size={18} />
        </button>
      </section>

      <h2 className="settings-block-title">Справка</h2>
      <section className="settings-list app-surface">
        {USER_GUIDE_SECTIONS.map((section) => {
          const open = openId === section.id
          return (
            <div key={section.id} className="settings-faq-item">
              <button
                type="button"
                className="settings-list-item settings-list-item-btn"
                onClick={() => setOpenId(open ? '' : section.id)}
                aria-expanded={open}
              >
                <span>{section.title}</span>
                <span className="settings-faq-toggle">{open ? '−' : '+'}</span>
              </button>
              {open && (
                <div className="settings-faq-body">
                  {section.body && <p>{section.body}</p>}
                  {section.items && (
                    <ul>
                      {section.items.map(([r, desc]) => (
                        <li key={r}>
                          <strong>{r}</strong> — {desc}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )
        })}
        <button type="button" className="settings-list-item settings-list-item-btn" onClick={resetTour}>
          <span>Показать приветствие снова</span>
        </button>
      </section>
    </div>
  )
}
