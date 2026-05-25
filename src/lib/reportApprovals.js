import { supabase } from './supabase'

export async function isPeriodApproved(periodFrom, periodTo) {
  const { data, error } = await supabase
    .from('workload_report_approvals')
    .select('id')
    .eq('period_from', periodFrom)
    .eq('period_to', periodTo)
    .eq('status', 'approved')
    .maybeSingle()
  if (error) return false
  return !!data
}

export async function approveReportInDb(report, userId, chiefName) {
  const { error } = await supabase.from('workload_report_approvals').insert({
    approved_by: userId,
    approved_at: new Date().toISOString(),
    period_from: report.period?.from,
    period_to: report.period?.to,
    period_label: report.period?.label ?? null,
    summary: report.summary,
    report_payload: { ...report, approvedByName: chiefName },
    status: 'approved',
  })
  if (error) throw error
}

export async function listRecentApprovals(limit = 10) {
  const { data, error } = await supabase
    .from('workload_report_approvals')
    .select('*, profiles:approved_by (full_name)')
    .order('approved_at', { ascending: false })
    .limit(limit)
  if (error) return []
  return data ?? []
}
