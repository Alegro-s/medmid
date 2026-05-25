import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { normalizeRole } from './roles'
import { PROFILE_FIELDS } from './profileSelect'

const RoleContext = createContext({ role: 'doctor', loading: true, profile: null, refresh: async () => {} })

export function RoleProvider({ session, children }) {
  const [role, setRole] = useState('doctor')
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = async () => {
    if (!session?.user?.id) {
      setRole('doctor')
      setProfile(null)
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('id', session.user.id)
      .maybeSingle()
    if (error) {
      const fallback = await supabase
        .from('profiles')
        .select('id, full_name, contact_email, role')
        .eq('id', session.user.id)
        .maybeSingle()
      setProfile(fallback.data)
      setRole(normalizeRole(fallback.data?.role))
      setLoading(false)
      return
    }
    setProfile(data)
    setRole(normalizeRole(data?.role))
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [session?.user?.id])

  return (
    <RoleContext.Provider value={{ role, profile, loading, refresh }}>
      {children}
    </RoleContext.Provider>
  )
}

export function useRole() {
  return useContext(RoleContext)
}
