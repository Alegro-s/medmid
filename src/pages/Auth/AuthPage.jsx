import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { resolveDoctorId } from '../../lib/resolveDoctor'
import BrandMark from '../../components/BrandMark'

function mapAuthError(msg) {
  const m = (msg || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'Неверный email или пароль'
  if (m.includes('user already registered') || m.includes('already registered')) {
    return 'Этот email уже зарегистрирован. Войдите или укажите другой адрес.'
  }
  return msg || 'Ошибка'
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [lastName, setLastName] = useState('')
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const fullNameTrimmed = [lastName, firstName, middleName]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    if (isLogin) {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        setError(mapAuthError(err.message))
      } else if (data.user) {
        await resolveDoctorId(data.user)
      }
    } else {
      if (!lastName.trim() || !firstName.trim()) {
        setError('Укажите фамилию и имя')
        setLoading(false)
        return
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают')
        setLoading(false)
        return
      }
      const { data, error: signErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullNameTrimmed },
        },
      })
      if (signErr) {
        setError(mapAuthError(signErr.message))
      } else if (data.user) {
        const profilePayload = {
          id: data.user.id,
          full_name: fullNameTrimmed,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          middle_name: middleName.trim() || null,
          contact_email: email.trim().toLowerCase(),
          role: 'doctor',
        }
        const { error: profileError } = await supabase.from('profiles').upsert(profilePayload)
        if (profileError) {
          setError(profileError.message)
        } else {
          const resolved = await resolveDoctorId(data.user)
          if (!resolved.id) {
            setError('Аккаунт создан, но профиль врача не привязан. Выполните SQL-миграцию 011 в Supabase.')
          } else {
            setSuccess('Аккаунт врача создан. Подтвердите email при необходимости и войдите.')
            setIsLogin(true)
          }
        }
      } else {
        setSuccess('Проверьте почту для подтверждения, затем войдите.')
        setIsLogin(true)
      }
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-card app-surface">
        <BrandMark variant="auth" className="auth-brand-mark" />
        <p className="auth-subtitle">Учёт загруженности медперсонала</p>

        <div className="auth-tabs">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`auth-tab ${isLogin ? 'auth-tab-active' : ''}`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`auth-tab ${!isLogin ? 'auth-tab-active' : ''}`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <>
              <div>
                <label className="crm-label">Фамилия</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="field-soft w-full py-2 px-3"
                />
              </div>
              <div>
                <label className="crm-label">Имя</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="field-soft w-full py-2 px-3"
                />
              </div>
              <div>
                <label className="crm-label">Отчество</label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="field-soft w-full py-2 px-3"
                />
              </div>
            </>
          )}
          <div>
            <label className="crm-label">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-soft w-full py-2 px-3"
            />
          </div>
          <div>
            <label className="crm-label">Пароль</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-soft w-full py-2 px-3"
            />
          </div>
          {!isLogin && (
            <div>
              <label className="crm-label">Повторите пароль</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field-soft w-full py-2 px-3"
              />
            </div>
          )}

          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Загрузка…' : isLogin ? 'Войти' : 'Создать аккаунт врача'}
          </button>
        </form>
      </div>
    </div>
  )
}
