import { BASE_URL } from './raidseed'
import type { Me, Tt2Token } from '../types/auth'

export function discordLoginUrl(): string {
  return `${BASE_URL}/auth/discord/login`
}

export async function getMe(): Promise<Me | null> {
  const res = await fetch(`${BASE_URL}/auth/me`, { credentials: 'include' })
  if (res.status === 401) return null
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export async function logout(): Promise<void> {
  const res = await fetch(`${BASE_URL}/auth/logout`, { method: 'POST', credentials: 'include' })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
}

export async function addTt2Token(token: string): Promise<Tt2Token> {
  const res = await fetch(`${BASE_URL}/auth/tokens`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export async function removeTt2Token(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/auth/tokens/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
}

export async function syncTt2Token(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/auth/tokens/${encodeURIComponent(id)}/sync`, {
    method: 'POST',
    credentials: 'include',
  })
  if (res.status === 429) throw new Error('Sync déjà en cours, réessaie dans un instant')
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
}
