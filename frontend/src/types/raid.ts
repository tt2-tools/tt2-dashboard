import type { PartKey, TitanConfig, TitanParts } from './titan'

export interface PartHp { body: number; armor?: number }
export interface Bonus  { bonus_type: string; bonus_amount: number }

export interface TitanRaidInfo {
  config: TitanConfig
  totalHp: number
  partHp: Partial<Record<PartKey, PartHp>>
  initialCursed: Partial<Record<PartKey, boolean>>
  areaDebuffs: Bonus[]
  cursedDebuffs: Bonus[]
}

export interface RaidInfo {
  titans: TitanRaidInfo[]
  areaBuffs: Bonus[]
}

export type RaidState = Record<string, TitanParts>

// Shape returned by the seed API (tt2-seed-parser, proxied at
// /seed/raids/{tier}/{level}) — mirrors api/Models/SeedFile.cs exactly.
export interface SeedTitanPart {
  part_id: string
  current_hp: number
  total_hp: number
  cursed: boolean | null
}

export interface SeedTitan {
  enemy_id: string
  enemy_name: string
  current_hp: number
  total_hp: number
  parts: SeedTitanPart[]
  area_debuffs: Bonus[] | null
  cursed_debuffs: Bonus[] | null
}

export interface SeedRaid {
  tier: number
  level: number
  spawn_sequence: string[]
  titans: SeedTitan[]
  area_buffs: Bonus[] | null
}
