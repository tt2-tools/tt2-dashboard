import { useState } from 'react'

// Screenshot-cropped icons, kept only as a fallback for card_ids missing from
// the official set in public/cards/ — same deterministic hash-pick as before.
const fallbackModules = import.meta.glob('../../assets/cardIcons/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>
const FALLBACK_ICONS = Object.keys(fallbackModules)
  .sort()
  .map((key) => fallbackModules[key])

function hashString(value: string): number {
  let hash = 0
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

type CardIconProps = {
  cardId: string
  size?: number
}

export default function CardIcon({ cardId, size = 56 }: CardIconProps) {
  const [errored, setErrored] = useState(false)
  const src = errored ? FALLBACK_ICONS[hashString(cardId) % FALLBACK_ICONS.length] : `/cards/${cardId}.png`

  return (
    <img
      key={cardId}
      src={src}
      alt={cardId}
      width={size}
      height={size}
      onError={() => setErrored(true)}
      style={{ display: 'block', margin: '0 auto', borderRadius: size * 0.18, objectFit: 'cover' }}
    />
  )
}
