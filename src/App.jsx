import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import { RoleProvider } from './lib/RoleContext'
import Layout from './components/Layout'
import AuthPage from './pages/Auth/AuthPage'
import Dashboard from './pages/Dashboard/Dashboard'
import ProfilePage from './pages/Profile/ProfilePage'
import WorkloadPage from './pages/Workload/WorkloadPage'
import ReportsPage from './pages/Reports/ReportsPage'
import InstitutionDashboard from './pages/Institution/InstitutionDashboard'
import AdminConsole from './pages/Admin/AdminConsole'
import AlertThresholds from './pages/Alerts/AlertThresholds'
import StaffDirectory from './pages/Staff/StaffDirectory'
import SettingsPage from './pages/Settings/SettingsPage'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted">Загрузка...</div>
      </div>
    )
  }

  return (
    <HashRouter>
      <RoleProvider session={session}>
        <Routes>
          <Route path="/auth" element={!session ? <AuthPage /> : <Navigate to="/" />} />
          <Route path="/" element={session ? <Layout><Dashboard /></Layout> : <Navigate to="/auth" />} />
          <Route path="/workload" element={session ? <Layout><WorkloadPage /></Layout> : <Navigate to="/auth" />} />
          <Route path="/reports" element={session ? <Layout><ReportsPage /></Layout> : <Navigate to="/auth" />} />
          <Route path="/staff" element={session ? <Layout><StaffDirectory /></Layout> : <Navigate to="/auth" />} />
          <Route path="/institution" element={session ? <Layout><InstitutionDashboard /></Layout> : <Navigate to="/auth" />} />
          <Route path="/admin-console" element={session ? <Layout><AdminConsole /></Layout> : <Navigate to="/auth" />} />
          <Route path="/alerts" element={session ? <Layout><AlertThresholds /></Layout> : <Navigate to="/auth" />} />
          <Route path="/settings" element={session ? <Layout><SettingsPage /></Layout> : <Navigate to="/auth" />} />
          <Route path="/profile" element={session ? <Layout><ProfilePage /></Layout> : <Navigate to="/auth" />} />
          <Route path="*" element={<Navigate to={session ? '/' : '/auth'} />} />
        </Routes>
      </RoleProvider>
    </HashRouter>
  )
}

export default App
