import { useEffect, useState } from 'react'
import type { PartKey } from '../types/titan'
import type { RaidInfo, RaidState, SeedRaid } from '../types/raid'
import { buildRaidInfo, buildInitialState, getLevels, getDefaultTier } from '../utils/raid'
import { getRaidsSeed } from '../api/raidseed'

export function useRaidState() {
  const [raids, setRaids] = useState<SeedRaid[]>([])
  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading')
  const [error, setError] = useState('')

  const [selectedTier, setSelectedTier] = useState<number>(0)
  const [selectedLevel, setSelectedLevel] = useState<number>(0)
  const [raidInfo, setRaidInfo] = useState<RaidInfo>({ titans: [], areaBuffs: [] })
  const [raidState, setRaidState] = useState<RaidState>({})

  useEffect(() => {
    let cancelled = false
    getRaidsSeed()
      .then((data) => {
        if (cancelled) return
        const tier = getDefaultTier(data)
        const level = getLevels(data, tier)[0] ?? 0
        const info = buildRaidInfo(data, tier, level)
        setRaids(data)
        setSelectedTier(tier)
        setSelectedLevel(level)
        setRaidInfo(info)
        setRaidState(buildInitialState(info))
        setStatus('idle')
      })
      .catch((err) => {
        if (cancelled) return
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Failed to load raid seed data')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectRaid = (tier: number, level: number) => {
    const info = buildRaidInfo(raids, tier, level)
    setRaidInfo(info)
    setRaidState(buildInitialState(info))
  }

  const handleTierChange = (value: string | null) => {
    if (!value) return
    const tier       = Number(value)
    const firstLevel = getLevels(raids, tier)[0] ?? 0
    setSelectedTier(tier)
    setSelectedLevel(firstLevel)
    selectRaid(tier, firstLevel)
  }

  const handleLevelChange = (value: string | null) => {
    if (!value) return
    const level = Number(value)
    setSelectedLevel(level)
    selectRaid(selectedTier, level)
  }

  const togglePart = (titanId: string, partKey: PartKey, field: 'disabled' | 'cursed') => {
    setRaidState((prev) => ({
      ...prev,
      [titanId]: {
        ...prev[titanId],
        [partKey]: {
          ...prev[titanId][partKey],
          [field]: !prev[titanId][partKey][field],
        },
      },
    }))
  }

  return {
    raids,
    status,
    error,
    selectedTier,
    selectedLevel,
    raidInfo,
    raidState,
    handleTierChange,
    handleLevelChange,
    togglePart,
  }
}
