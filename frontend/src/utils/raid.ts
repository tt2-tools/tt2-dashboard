import type { PartKey } from '../types/titan'
import { PART_KEYS, initialParts } from '../types/titan'
import type { RaidInfo, RaidState, TitanRaidInfo, PartHp, SeedRaid, SeedTitanPart } from '../types/raid'

// TT2 has 5 numbered raid tiers plus a 6th "Master" tier — the seed API
// represents Master with the sentinel raw tier value 9999 instead of 6.
const MASTER_TIER_DISPLAY = 6
const MASTER_TIER_RAW = 9999

const toRawTier = (displayTier: number): number =>
  displayTier === MASTER_TIER_DISPLAY ? MASTER_TIER_RAW : displayTier

const toDisplayTier = (rawTier: number): number =>
  rawTier === MASTER_TIER_RAW ? MASTER_TIER_DISPLAY : rawTier

export const TIERS = [1, 2, 3, 4, 5, MASTER_TIER_DISPLAY]

export const TIER_LABELS: Partial<Record<number, string>> = {
  [MASTER_TIER_DISPLAY]: 'Master',
}

// Defaults to whichever tier the fetched seed data actually has, so the page
// doesn't open on an empty tier if a given tier has no seed data yet.
export const getDefaultTier = (raids: SeedRaid[]): number =>
  raids[0] ? toDisplayTier(raids[0].tier) : TIERS[0]

export const getLevels = (raids: SeedRaid[], displayTier: number): number[] =>
  raids.filter((r) => r.tier === toRawTier(displayTier)).map((r) => r.level)

// part_id in the seed API is "Body<Suffix>" / "Armor<Suffix>" (e.g.
// "BodyHead" / "ArmorHead") — the suffix matches PART_KEY_TO_IMAGE_KEY's
// values with the "Armor" prefix stripped.
const PART_SUFFIX_TO_KEY: Record<string, PartKey> = {
  Head: 'head',
  ChestUpper: 'torso',
  ArmUpperLeft: 'shoulder_l',
  ArmUpperRight: 'shoulder_r',
  HandLeft: 'hand_l',
  HandRight: 'hand_r',
  LegUpperLeft: 'leg_l',
  LegUpperRight: 'leg_r',
}

function resolvePartId(partId: string): { key: PartKey; layer: 'body' | 'armor' } | null {
  const layer = partId.startsWith('Armor') ? 'armor' : partId.startsWith('Body') ? 'body' : null
  if (!layer) return null
  const key = PART_SUFFIX_TO_KEY[partId.slice(layer === 'armor' ? 5 : 4)]
  return key ? { key, layer } : null
}

function buildPartHpAndCursed(parts: SeedTitanPart[]) {
  const partHp: Partial<Record<PartKey, PartHp>> = {}
  const initialCursed: Partial<Record<PartKey, boolean>> = {}

  for (const part of parts) {
    const resolved = resolvePartId(part.part_id)
    if (!resolved) {
      console.warn(`[raid] Unmapped seed part_id "${part.part_id}" — skipping`)
      continue
    }
    const { key, layer } = resolved
    partHp[key] = { ...partHp[key], body: partHp[key]?.body ?? 0, [layer]: part.total_hp }
    if (part.cursed) initialCursed[key] = true
  }

  return { partHp, initialCursed }
}

export function buildRaidInfo(raids: SeedRaid[], displayTier: number, level: number): RaidInfo {
  const raid = raids.find((r) => r.tier === toRawTier(displayTier) && r.level === level)
  if (!raid) return { titans: [], areaBuffs: [] }

  const titans: TitanRaidInfo[] = raid.titans.map((titan) => {
    const { partHp, initialCursed } = buildPartHpAndCursed(titan.parts)
    return {
      config: {
        id: titan.enemy_id,
        name: titan.enemy_name,
        hasArmor: PART_KEYS.some((key) => partHp[key]?.armor !== undefined),
      },
      totalHp: titan.total_hp,
      partHp,
      initialCursed,
      areaDebuffs: titan.area_debuffs ?? [],
      cursedDebuffs: titan.cursed_debuffs ?? [],
    }
  })

  return { titans, areaBuffs: raid.area_buffs ?? [] }
}

export function buildInitialState(raidInfo: RaidInfo): RaidState {
  return Object.fromEntries(
    raidInfo.titans.map((titan) => {
      const parts = initialParts()
      for (const key of PART_KEYS) {
        if (titan.initialCursed[key]) parts[key].cursed = true
      }
      return [titan.config.id, parts]
    }),
  )
}
