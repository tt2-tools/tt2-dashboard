import { BASE_URL } from './raidseed'
import type { PlayerDetail } from '../types/api'

export async function getPlayer(playerCode: string): Promise<PlayerDetail> {
  const res = await fetch(`${BASE_URL}/players/${encodeURIComponent(playerCode)}`)
  if (!res.ok) {
    throw new Error(res.status === 404 ? 'Player not found' : `Request failed (${res.status})`)
  }
  return res.json()
}
