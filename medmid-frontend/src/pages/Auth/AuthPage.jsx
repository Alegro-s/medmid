import { useState } from 'react'
import { supabase } from '../../lib/supabase'

function formatSnilsInput(raw) {
  const d = raw.replace(/\D/g, '').slice(0, 11)
  if (!d.length) return ''
  const a = d.slice(0, 3)
  const b = d.slice(3, 6)
  const c = d.slice(6, 9)
  const e = d.slice(9, 11)
  let out = a
  if (b.length) out += `-${b}`
  if (c.length) out += `-${c}`
  if (e.length) out += ` ${e}`
  return out
}

function canonicalSnils(raw) {
  const d = raw.replace(/\D/g, '')
  if (d.length !== 11) return null
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6, 9)} ${d.slice(9, 11)}`
}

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
  const [birthDate, setBirthDate] = useState('')
  const [snils, setSnils] = useState('')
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
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) setError(mapAuthError(err.message))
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
      if (!birthDate) {
        setError('Укажите дату рождения')
        setLoading(false)
        return
      }
      const snilsCanon = canonicalSnils(snils)
      if (!snilsCanon) {
        setError('СНИЛС: введите 11 цифр')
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
          role: 'patient',
        }
        const patientPayload = {
          user_id: data.user.id,
          full_name: fullNameTrimmed,
          birth_date: birthDate,
          snils: snilsCanon,
        }
        const [{ error: profileError }, { error: patientError }] = await Promise.all([
          supabase.from('profiles').upsert(profilePayload),
          supabase.from('patients').upsert(patientPayload, { onConflict: 'user_id' }),
        ])
        if (profileError || patientError) {
          setError(profileError?.message || patientError?.message || 'Ошибка сохранения профиля')
        } else {
          setSuccess('Аккаунт создан. Подтвердите email и выполните вход.')
          setIsLogin(true)
        }
      } else {
        setSuccess(
          'Если включено подтверждение email, проверьте почту и завершите регистрацию по ссылке, затем войдите.',
        )
        setIsLogin(true)
      }
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="app-surface shadow-2xl w-full max-w-md p-8">
        <h1 className="text-3xl font-bold text-center text-main mb-2">medmid</h1>
        <p className="text-center text-muted mb-6">Помощник врача</p>

        <div className="flex justify-center space-x-4 mb-6">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`px-4 py-2 text-sm font-medium rounded-full transition ${
              isLogin ? 'bg-blue-600 text-white' : 'field-soft text-muted hover:opacity-90'
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`px-4 py-2 text-sm font-medium rounded-full transition ${
              !isLogin ? 'bg-blue-600 text-white' : 'field-soft text-muted hover:opacity-90'
            }`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-main mb-1">Фамилия</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-main mb-1">Имя</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-main mb-1">Отчество (необязательно)</label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-main mb-1">Дата рождения</label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-main mb-1">СНИЛС</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  placeholder="123-456-789 00"
                  value={snils}
                  onChange={(e) => setSnils(formatSnilsInput(e.target.value))}
                  className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-main mb-1">Почта</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-main mb-1">Пароль</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
            />
          </div>
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-main mb-1">Повторите пароль</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full field-soft px-4 py-2 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
              />
            </div>
          )}

          {error && <div className="text-red-500 text-sm bg-red-50 p-2 rounded">{error}</div>}
          {success && <div className="text-emerald-700 text-sm bg-emerald-50 p-2 rounded">{success}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
          >
            {loading ? 'Загрузка...' : isLogin ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>
      </div>
    </div>
  )
}
