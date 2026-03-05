import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import AuthPage from './pages/Auth/AuthPage'
import Dashboard from './pages/Dashboard/Dashboard'
import Schedule from './pages/Schedule/Schedule'
import AppointmentForm from './pages/AppointmentForm/AppointmentForm'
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
        <div className="text-gray-600">Загрузка...</div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={!session ? <AuthPage /> : <Navigate to="/" />} />
        <Route path="/" element={session ? <Layout><Dashboard /></Layout> : <Navigate to="/auth" />} />
        <Route path="/schedule" element={session ? <Layout><Schedule /></Layout> : <Navigate to="/auth" />} />
        <Route path="/appointment" element={session ? <Layout><AppointmentForm /></Layout> : <Navigate to="/auth" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App