export const ROLES = {
  DOCTOR: 'doctor',
  HEAD: 'head_of_department',
  ADMIN: 'admin',
  CHIEF: 'chief_doctor',
}

export const ROLE_LABELS = {
  [ROLES.DOCTOR]: 'Врач',
  [ROLES.HEAD]: 'Заведующий отделением',
  [ROLES.ADMIN]: 'Администратор',
  [ROLES.CHIEF]: 'Главный врач',
}

export function normalizeRole(role) {
  const r = (role || '').toLowerCase().trim()
  if (Object.values(ROLES).includes(r)) return r
  if (r === 'staff') return ROLES.DOCTOR
  return ROLES.DOCTOR
}

export function canViewOwnSchedule(role) {
  return true
}

export function canEditAppointments(role) {
  return role === ROLES.ADMIN
}

export function canViewDepartmentWorkload(role) {
  return [ROLES.HEAD, ROLES.ADMIN, ROLES.CHIEF].includes(role)
}

export function canManageDepartmentReports(role) {
  return [ROLES.HEAD, ROLES.ADMIN, ROLES.CHIEF].includes(role)
}

export function canConfigureAlerts(role) {
  return [ROLES.HEAD, ROLES.ADMIN].includes(role)
}

export function canManageUsers(role) {
  return role === ROLES.ADMIN
}

export function canExportEgisz(role) {
  return role === ROLES.ADMIN
}

export function canViewSystemLogs(role) {
  return role === ROLES.ADMIN
}

export function canViewInstitutionDashboard(role) {
  return [ROLES.CHIEF, ROLES.ADMIN].includes(role)
}

export function canApproveReports(role) {
  return role === ROLES.CHIEF
}

export function canViewAdminConsole(role) {
  return role === ROLES.ADMIN
}

export function canEditWorkload(role) {
  return [ROLES.ADMIN, ROLES.HEAD].includes(role)
}
