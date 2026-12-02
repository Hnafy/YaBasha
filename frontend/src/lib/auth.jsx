import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiClient } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = async () => {
    try {
      const data = await apiClient.get('/auth/me')
      setUser(data.user || null)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const login = async (username, password) => {
    const data = await apiClient.post('/auth/login', { username, password })
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    try { await apiClient.post('/auth/logout') } catch {}
    setUser(null)
  }

  const value = useMemo(() => ({ user, loading, login, logout, refresh, setUser }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
