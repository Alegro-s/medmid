import { supabase } from './supabase'

export async function resolveDoctorId(user) {
  if (!user?.id) return { id: null, reason: 'no_user' }

  const { data: byUid, error: e1 } = await supabase
    .from('doctors')
    .select('id, user_id, contact_email')
    .eq('user_id', user.id)
    .maybeSingle()
  if (e1) throw e1
  if (byUid?.id) return { id: byUid.id, linked: true }

  const emailNorm = (user.email || '').trim().toLowerCase()
  if (emailNorm) {
    const { data: docs, error: e2 } = await supabase.from('doctors').select('id, user_id, contact_email')
    if (e2) throw e2

    const matches = (docs || []).filter(
      (d) => d.contact_email && String(d.contact_email).trim().toLowerCase() === emailNorm,
    )

    if (matches.length === 1) {
      const card = matches[0]
      if (!card.user_id || card.user_id === user.id) {
        if (!card.user_id) {
          const { error: upErr } = await supabase.from('doctors').update({ user_id: user.id }).eq('id', card.id)
          if (upErr) {
            return { id: card.id, linked: false, reason: 'link_denied', detail: upErr.message }
          }
        }
        return { id: card.id, linked: !card.user_id }
      }
      if (card.user_id !== user.id) return { id: null, reason: 'taken' }
    }
    if (matches.length > 1) return { id: null, reason: 'ambiguous' }
  }

  const { data: ensured, error: rpcErr } = await supabase.rpc('ensure_doctor_for_user', {
    p_user_id: user.id,
  })
  if (rpcErr) {
    if (rpcErr.message?.includes('ensure_doctor_for_user')) {
      return { id: null, reason: 'no_card' }
    }
    throw rpcErr
  }
  if (ensured) return { id: ensured, linked: true, created: true }

  return { id: null, reason: 'no_card' }
}

export function doctorResolveHint(reason) {
  const hints = {
    no_user: 'Сессия не найдена. Войдите снова.',
    no_email: 'У аккаунта не указан email.',
    no_card:
      'Не удалось создать профиль врача. Выполните миграцию 011_dual_role_doctor_patient.sql в Supabase или обратитесь к администратору.',
    ambiguous: 'Найдено несколько карточек врача с вашим email.',
    taken: 'Карточка врача с этим email уже привязана к другому пользователю.',
    link_denied: 'Не удалось привязать профиль врача.',
  }
  return hints[reason] || 'Не удалось определить профиль врача.'
}
