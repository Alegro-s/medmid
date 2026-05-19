import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import AuthPage from './pages/Auth/AuthPage'
import Dashboard from './pages/Dashboard/Dashboard'
import ScheduleCrm from './pages/Schedule/ScheduleCrm'
import ProfilePage from './pages/Profile/ProfilePage'
import WorkloadPage from './pages/Workload/WorkloadPage'
import Layout from './components/Layout'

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
      <Routes>
        <Route path="/auth" element={!session ? <AuthPage /> : <Navigate to="/" />} />
        <Route path="/" element={session ? <Layout><Dashboard /></Layout> : <Navigate to="/auth" />} />
        <Route path="/schedule" element={session ? <Layout><ScheduleCrm /></Layout> : <Navigate to="/auth" />} />
        <Route path="/workload" element={session ? <Layout><WorkloadPage /></Layout> : <Navigate to="/auth" />} />
        <Route path="/profile" element={session ? <Layout><ProfilePage /></Layout> : <Navigate to="/auth" />} />
        <Route path="*" element={<Navigate to={session ? '/' : '/auth'} />} />
      </Routes>
    </HashRouter>
  )
}

export default App