import { supabase } from './supabase'

export async function getSetting(key, fallback = null) {
  const { data, error } = await supabase
    .from('institution_settings')
    .select('value')
    .eq('key', key)
    .maybeSingle()
  if (error || !data) return fallback
  return data.value ?? fallback
}

export async function upsertSetting(key, value, userId) {
  const { error } = await supabase.from('institution_settings').upsert({
    key,
    value,
    updated_by: userId ?? null,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function getKpiAlertThreshold() {
  const v = await getSetting('kpi_alert_threshold', { percent: 85 })
  const p = Number(v?.percent)
  return !Number.isNaN(p) && p > 0 ? p : 85
}

export async function saveKpiAlertThreshold(percent, userId) {
  await upsertSetting('kpi_alert_threshold', { percent }, userId)
}
