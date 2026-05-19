import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [email, setEmail] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: userData } = await supabase.auth.getUser()
      const user = userData?.user
      if (!user) {
        setLoading(false)
        return
      }
      setEmail(user.email || '')

      const { data } = await supabase
        .from('profiles')
        .select('full_name, role, organization_id, contact_email, contact_phone')
        .eq('id', user.id)
        .maybeSingle()

      if (data?.organization_id) {
        const { data: org } = await supabase
          .from('organizations')
          .select('name')
          .eq('id', data.organization_id)
          .maybeSingle()
        setOrganizationName(org?.name || '')
      } else {
        setOrganizationName('')
      }

      setProfile(data)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return <div className="text-muted">Загрузка профиля...</div>
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-main">Профиль</h1>
      <div className="app-surface shadow-sm p-6">
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-muted">ФИО</dt>
            <dd className="text-main font-medium">{profile?.full_name || 'Не заполнено'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Роль</dt>
            <dd className="text-main font-medium">{profile?.role || 'staff'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Организация</dt>
            <dd className="text-main font-medium">{organizationName || 'Не указана'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd className="text-main font-medium">{profile?.contact_email || email || 'Не указан'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Телефон</dt>
            <dd className="text-main font-medium">{profile?.contact_phone || 'Не указан'}</dd>
          </div>
        </dl>
      </div>
      <div className="app-surface shadow-sm p-6">
        <h2 className="text-lg font-semibold text-main mb-2">Подсказки интерфейса</h2>
        <p className="text-sm text-muted mb-4">
          Показать приветственный тур по разделам CRM снова.
        </p>
        <button
          type="button"
          className="crm-tab px-4 py-2"
          onClick={() => {
            localStorage.removeItem('medmid_welcome_seen_v1')
            window.location.reload()
          }}
        >
          Показать приветствие снова
        </button>
      </div>
    </div>
  )
}
