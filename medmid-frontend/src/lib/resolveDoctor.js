import { supabase } from './supabase'

/**
 * doctor.id: по user_id, иначе по contact_email === email пользователя и при необходимости user_id (RLS doctor_self_link_profile).
 */
export async function resolveDoctorId(user) {
  const { data: byUid, error: e1 } = await supabase
    .from('doctors')
    .select('id, user_id, contact_email')
    .eq('user_id', user.id)
    .maybeSingle()
  if (e1) throw e1
  if (byUid?.id) return { id: byUid.id, linked: true }

  const emailNorm = (user.email || '').trim().toLowerCase()
  if (!emailNorm) return { id: null, reason: 'no_email' }

  const { data: docs, error: e2 } = await supabase.from('doctors').select('id, user_id, contact_email')
  if (e2) throw e2

  const matches = (docs || []).filter(
    (d) => d.contact_email && String(d.contact_email).trim().toLowerCase() === emailNorm,
  )

  if (matches.length === 0) return { id: null, reason: 'no_card' }
  if (matches.length > 1) return { id: null, reason: 'ambiguous' }

  const card = matches[0]
  if (card.user_id && card.user_id !== user.id) return { id: null, reason: 'taken' }

  if (!card.user_id) {
    const { error: upErr } = await supabase.from('doctors').update({ user_id: user.id }).eq('id', card.id)
    if (upErr) return { id: null, reason: 'link_denied', detail: upErr.message }
  }

  return { id: card.id, linked: !card.user_id }
}

export function doctorResolveHint(reason, detail) {
  const hints = {
    no_email: 'У аккаунта нет email — привязка к карточке врача невозможна.',
    no_card:
      'Нет строки в «Врачи» с тем же email, что у входа. Укажите в таблице doctors поле contact_email = ваш email, либо выполните SQL из shared_supabase/migrations/009_doctors_link_users.sql (блок UPDATE). Для демо в сиде: doc1@example.org … doc6@example.org.',
    ambiguous: 'Найдено несколько врачей с таким email — исправьте contact_email в БД.',
    taken: 'Карточка врача с этим email уже привязана к другому пользователю.',
    link_denied: `Не удалось привязать карточку: ${detail || 'нет прав (выполните миграцию 009 или UPDATE от администратора).'}`,
  }
  return hints[reason] || 'Не удалось определить врача.'
}
