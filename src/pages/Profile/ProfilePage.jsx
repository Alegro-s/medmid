import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useRole } from '../../lib/RoleContext'
import { ROLE_LABELS } from '../../lib/roles'
import { shareColleagueCard } from '../../lib/share'
import { IconMail, IconPhone, IconHospital, IconShare } from '../../components/icons'

function avatarUrl(name, email) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'U')}&background=4285F4&color=fff&size=160&bold=true`
}

export default function ProfilePage() {
  const { role, profile: ctxProfile } = useRole()
  const [profile, setProfile] = useState(null)
  const [email, setEmail] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [loading, setLoading] = useState(true)
  const [shareMsg, setShareMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: userData } = await supabase.auth.getUser()
      const user = userData?.user
      if (!user) {
        setLoading(false)
        return
      }
      setEmail(user.email || '')

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, role, organization, contact_email, contact_phone, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        const fallback = await supabase
          .from('profiles')
          .select('full_name, role, contact_email, contact_phone, organization')
          .eq('id', user.id)
          .maybeSingle()
        setProfile(fallback.data || ctxProfile)
        setOrganizationName(fallback.data?.organization || '')
        setLoading(false)
        return
      }

      setOrganizationName(data?.organization || '')
      setProfile(data || ctxProfile)
      setLoading(false)
    }
    load()
  }, [ctxProfile])

  const displayName =
    profile?.full_name ||
    [profile?.last_name, profile?.first_name].filter(Boolean).join(' ') ||
    'Пользователь'

  const onShare = async () => {
    const r = await shareColleagueCard({
      full_name: displayName,
      specialty: ROLE_LABELS[role] || role,
      contact_email: profile?.contact_email || email,
      contact_phone: profile?.contact_phone,
      kpi: 0,
      patients_count: 0,
    })
    if (!r.aborted) setShareMsg(r.method === 'share' ? 'Отправлено' : 'Скопировано')
  }

  if (loading) return <div className="text-muted p-6">Загрузка профиля…</div>

  return (
    <div className="profile-page page-stack">
      <Link to="/settings" className="profile-back">
        ← Настройки
      </Link>

      <section className="profile-hero app-surface">
        <img src={avatarUrl(displayName, email)} alt="" className="profile-avatar" />
        <h1 className="profile-name">{displayName}</h1>
        <span className="profile-role-badge">{ROLE_LABELS[role] || profile?.role || '—'}</span>
        {organizationName && (
          <p className="profile-org">
            <IconHospital size={16} />
            {organizationName}
          </p>
        )}
      </section>

      <section className="app-surface profile-fields">
        <h2 className="profile-section-title">Контакты</h2>
        <dl className="profile-dl">
          <div className="profile-dl-row">
            <dt>
              <IconMail size={18} />
              Почта
            </dt>
            <dd>
              <a href={`mailto:${profile?.contact_email || email}`}>
                {profile?.contact_email || email || '—'}
              </a>
            </dd>
          </div>
          <div className="profile-dl-row">
            <dt>
              <IconPhone size={18} />
              Телефон
            </dt>
            <dd>
              {profile?.contact_phone ? (
                <a href={`tel:${profile.contact_phone}`}>{profile.contact_phone}</a>
              ) : (
                <span className="text-muted">Не указан</span>
              )}
            </dd>
          </div>
          <div className="profile-dl-row">
            <dt>
              <IconHospital size={18} />
              Роль в CRM
            </dt>
            <dd>{ROLE_LABELS[role] || role}</dd>
          </div>
        </dl>
        <button type="button" className="btn-primary btn-block profile-share-btn" onClick={onShare}>
          <IconShare size={18} />
          Поделиться контактом
        </button>
        {shareMsg && <p className="profile-share-msg">{shareMsg}</p>}
      </section>
    </div>
  )
}
