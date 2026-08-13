import { BASE_URL } from './raidseed'
import type { MyClan, Player } from '../types/api'

export async function getMyClans(): Promise<MyClan[]> {
  const res = await fetch(`${BASE_URL}/account/clans`, { credentials: 'include' })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export async function getClanPlayers(clanCode: string): Promise<Player[]> {
  const res = await fetch(`${BASE_URL}/clans/${encodeURIComponent(clanCode)}/players`)
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}
