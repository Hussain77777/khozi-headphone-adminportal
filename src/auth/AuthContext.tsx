import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiGet, apiSend, ensureCsrf } from '../api/client'
import type { StaffProfile } from '../types'

type AuthValue = {
  user: StaffProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  can: (permission: string) => boolean
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ensureCsrf()
      .then(() => apiGet<StaffProfile>('/auth/me'))
      .then((res) => { if (active) setUser(res.data) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiSend<StaffProfile>('/auth/login', 'POST', { email, password })
    setUser(res.data)
  }, [])

  const logout = useCallback(async () => {
    await apiSend('/auth/logout', 'POST')
    setUser(null)
  }, [])

  const can = useCallback((permission: string) => Boolean(user?.permissions.includes(permission)), [user])

  const value = useMemo(() => ({ user, loading, login, logout, can }), [user, loading, login, logout, can])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('Auth missing')
  return value
}
