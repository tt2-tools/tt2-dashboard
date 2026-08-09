import { useState } from 'react'
import { Box, Button, Group, Loader, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core'
import { IconCopy, IconRefresh, IconSearch, IconX } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import CardIcon from '../components/CardIcon/CardIcon'
import { getPlayer } from '../api/players'
import { CARD_CATALOG } from '../data/cardCatalog'
import type { PlayerCard, PlayerDetail } from '../types/api'

// Always show every known card, defaulting to level 0 for ones the player has no row for yet.
function withFullCatalog(cards: PlayerCard[]): PlayerCard[] {
  const byId = new Map(cards.map((card) => [card.card_id, card]))
  return CARD_CATALOG.map(
    (cardId) => byId.get(cardId) ?? { card_id: cardId, level: 0, updated_at: '' },
  )
}

export default function CardListPage() {
  const [playerCode, setPlayerCode] = useState('')
  const [player, setPlayer] = useState<PlayerDetail | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')

  const loadPlayer = async (code: string) => {
    if (!code) return
    setStatus('loading')
    setError('')
    try {
      setPlayer(await getPlayer(code))
      setStatus('idle')
    } catch (err) {
      setPlayer(null)
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  const copyCardData = () => {
    if (!player) return
    navigator.clipboard.writeText(JSON.stringify(player.cards, null, 2))
    notifications.show({ message: 'Card data copied as JSON', color: 'ember' })
  }

  const clearPlayer = () => {
    setPlayer(null)
    setPlayerCode('')
    setStatus('idle')
    setError('')
  }

  return (
    <Stack gap="xl" align="center">
      <Box style={{ alignSelf: 'flex-start' }}>
        <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 2 }}>
          Player Lookup
        </Text>
        <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
          Cards
        </Title>
        <Text size="sm" c="dimmed">
          Enter a player code to see their card levels
        </Text>
      </Box>

      <Group style={{ alignSelf: 'flex-start' }}>
        <TextInput
          placeholder="Player code"
          value={playerCode}
          onChange={(e) => setPlayerCode(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadPlayer(playerCode.trim())}
          leftSection={<IconSearch size={16} />}
          w={280}
        />
      </Group>

      {status === 'loading' && <Loader color="ember" />}
      {status === 'error' && <Text c="red.4">{error}</Text>}

      {player && (
        <Box className="card-menu" style={{ width: '100%', maxWidth: 960 }}>
          <Title order={3} ff="Teko, sans-serif" fw={600} fz={30} ta="center" mb="md">
            {player.player.name}
          </Title>

          <Box className="card-menu__well">
            <Stack gap="md">
              <Group justify="flex-end">
                <Text size="sm" c="dimmed">
                  {player.cards.length} / {CARD_CATALOG.length} cards
                </Text>
              </Group>

              <SimpleGrid cols={{ base: 3, xs: 4, sm: 5, md: 6 }} spacing={12}>
                {withFullCatalog(player.cards).map((card) => (
                  <div
                    key={card.card_id}
                    className={`card-tile${card.level === 0 ? ' card-tile--empty' : ''}`}
                    title={card.card_id}
                  >
                    <div className="card-tile__icon">
                      <CardIcon cardId={card.card_id} size={32} />
                    </div>
                    <div className="card-tile__level">{card.level}</div>
                  </div>
                ))}
              </SimpleGrid>
            </Stack>
          </Box>

          <Group justify="space-between" mt="lg">
            <Group gap="xs">
              <Button
                variant="light"
                color="ember"
                size="xs"
                leftSection={<IconRefresh size={14} />}
                onClick={() => loadPlayer(player.player.player_code)}
              >
                Refresh
              </Button>
              <Button
                variant="light"
                color="ember"
                size="xs"
                leftSection={<IconCopy size={14} />}
                onClick={copyCardData}
              >
                Copy JSON
              </Button>
            </Group>
            <Button color="ember" leftSection={<IconX size={16} />} onClick={clearPlayer}>
              Clear
            </Button>
          </Group>
        </Box>
      )}
    </Stack>
  )
}
