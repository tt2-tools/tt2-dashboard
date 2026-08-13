import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { MyClan } from '../types/api'
import { getMyClans } from '../api/account'
import { useAuth } from './AuthContext'

interface AccountContextValue {
  myClans: MyClan[]
  selected: MyClan | null
  selectedPlayerCode: string | null
  setSelectedPlayerCode: (code: string | null) => void
  refresh: () => Promise<void>
}

const AccountContext = createContext<AccountContextValue | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [myClans, setMyClans] = useState<MyClan[]>([])
  const [selectedPlayerCode, setSelectedPlayerCode] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setMyClans([])
      setSelectedPlayerCode(null)
      return
    }
    try {
      const data = await getMyClans()
      setMyClans(data)
      setSelectedPlayerCode((current) =>
        current && data.some((c) => c.player_code === current) ? current : (data[0]?.player_code ?? null),
      )
    } catch {
      setMyClans([])
    }
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  const selected = myClans.find((c) => c.player_code === selectedPlayerCode) ?? null

  return (
    <AccountContext.Provider value={{ myClans, selected, selectedPlayerCode, setSelectedPlayerCode, refresh }}>
      {children}
    </AccountContext.Provider>
  )
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error('useAccount must be used within an AccountProvider')
  return ctx
}
