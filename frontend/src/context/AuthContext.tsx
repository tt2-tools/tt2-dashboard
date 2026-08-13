import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Me } from '../types/auth'
import { getMe, logout as logoutRequest } from '../api/auth'

interface AuthContextValue {
  user: Me | null
  status: 'loading' | 'idle' | 'error'
  refresh: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null)
  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading')

  const refresh = useCallback(async () => {
    setStatus('loading')
    try {
      setUser(await getMe())
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const logout = useCallback(async () => {
    await logoutRequest()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, status, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
