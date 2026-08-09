export type TitanName =
  | 'Lojak'
  | 'Takedar'
  | 'Jukk'
  | 'Sterl'
  | 'Mohaca'
  | 'Terro'
  | 'Klonk'
  | 'Priker'

export type PartKey =
  | 'head'
  | 'torso'
  | 'shoulder_l'
  | 'shoulder_r'
  | 'hand_l'
  | 'hand_r'
  | 'leg_l'
  | 'leg_r'

export interface BodyPartState {
  disabled: boolean
  cursed: boolean  // only relevant when titan has armor
}

export type TitanParts = Record<PartKey, BodyPartState>

export interface TitanConfig {
  id: string
  name: string
  spec?: string
  hasArmor: boolean
  imageMap?: Record<string, string>
}

export const PART_KEY_TO_IMAGE_KEY: Record<PartKey, string> = {
  head:       'ArmorHead',
  torso:      'ArmorChestUpper',
  shoulder_l: 'ArmorArmUpperLeft',
  shoulder_r: 'ArmorArmUpperRight',
  hand_l:     'ArmorHandLeft',
  hand_r:     'ArmorHandRight',
  leg_l:      'ArmorLegUpperLeft',
  leg_r:      'ArmorLegUpperRight',
}

// Each titan's part PNGs share a common canvas, but that canvas's size differs
// per titan. `canvas` + per-part pixel bounding boxes (of the non-transparent
// area) come from src/assets/titanLayout.json, measured per titan so an SVG
// viewBox can reproduce the exact native aspect ratio and hitboxes can line
// up with the actual artwork instead of a shared/guessed layout.
export interface TitanLayout {
  canvas: { width: number; height: number }
  hitZones: Record<PartKey, { x: number; y: number; width: number; height: number }>
}

// Paint order for the clickable <rect> hitboxes: torso goes first (it's the
// largest box and overlaps every limb) so the smaller, more specific limb
// hitboxes are painted after it and win clicks in the overlapping areas.
export const HITBOX_PAINT_ORDER: PartKey[] = [
  'torso',
  'head',
  'shoulder_l', 'shoulder_r',
  'hand_l', 'hand_r',
  'leg_l', 'leg_r',
]

export const PART_INFO: Record<PartKey, { label: string }> = {
  head:       { label: 'Tête' },
  torso:      { label: 'Torse' },
  shoulder_l: { label: 'Épaule G' },
  shoulder_r: { label: 'Épaule D' },
  hand_l:     { label: 'Main G' },
  hand_r:     { label: 'Main D' },
  leg_l:      { label: 'Jambe G' },
  leg_r:      { label: 'Jambe D' },
}

export const PART_KEYS: PartKey[] = [
  'head', 'torso',
  'shoulder_l', 'shoulder_r',
  'hand_l', 'hand_r',
  'leg_l', 'leg_r',
]

export const initialParts = (): TitanParts =>
  Object.fromEntries(
    PART_KEYS.map((k) => [k, { disabled: false, cursed: false }]),
  ) as TitanParts
