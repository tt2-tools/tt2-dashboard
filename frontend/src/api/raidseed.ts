import type { SeedRaid } from '../types/raid'

export const BASE_URL = import.meta.env.VITE_API_URL

// The whole seed file only changes ~weekly upstream and the api already caches
// it server-side, but this keeps repeated tier/level switches from re-fetching
// within a session.
let raidsSeedPromise: Promise<SeedRaid[]> | null = null

async function fetchRaidsSeed(): Promise<SeedRaid[]> {
  const res = await fetch(`${BASE_URL}/seed/raids`)
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export function getRaidsSeed(): Promise<SeedRaid[]> {
  raidsSeedPromise ??= fetchRaidsSeed().catch((err) => {
    raidsSeedPromise = null
    throw err
  })
  return raidsSeedPromise
}

export async function getRaidSeed(tier: number, level: number): Promise<SeedRaid> {
  const res = await fetch(`${BASE_URL}/seed/raids/${tier}/${level}`)
  if (!res.ok) {
    throw new Error(res.status === 404 ? 'Raid not found' : `Request failed (${res.status})`)
  }
  return res.json()
}