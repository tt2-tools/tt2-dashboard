import { useState } from 'react'
import { IconQuestionMark } from '@tabler/icons-react'

type CardIconProps = {
  cardId: string
  size?: number
}

export default function CardIcon({ cardId, size = 56 }: CardIconProps) {
  const [errored, setErrored] = useState(false)

  if (errored) {
    return (
      <div
        title={cardId}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          margin: '0 auto',
          borderRadius: size * 0.18,
          background: 'var(--mantine-color-dark-6)',
          border: '1px solid var(--mantine-color-dark-4)',
        }}
      >
        <IconQuestionMark size={size * 0.55} color="var(--mantine-color-dimmed)" />
      </div>
    )
  }

  return (
    <img
      key={cardId}
      src={`/cards/${cardId}.png`}
      alt={cardId}
      width={size}
      height={size}
      onError={() => setErrored(true)}
      style={{ display: 'block', margin: '0 auto', borderRadius: size * 0.18, objectFit: 'cover' }}
    />
  )
}
