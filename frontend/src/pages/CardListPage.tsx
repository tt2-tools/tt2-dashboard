import { useEffect, useState } from 'react'
import { Box, Button, Group, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { IconCopy, IconRefresh } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { notifications } from '@mantine/notifications'
import CardIcon from '../components/CardIcon/CardIcon'
import { getPlayer } from '../api/players'
import { useAccount } from '../context/AccountContext'
import { useAuth } from '../context/AuthContext'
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
  const { user } = useAuth()
  const { myClans, selectedPlayerCode } = useAccount()
  const [player, setPlayer] = useState<PlayerDetail | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')

  const loadPlayer = async (code: string) => {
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

  // Card menu follows the account selected in the top bar.
  useEffect(() => {
    if (!selectedPlayerCode) return
    loadPlayer(selectedPlayerCode)
  }, [selectedPlayerCode])

  const copyCardData = () => {
    if (!player) return
    navigator.clipboard.writeText(JSON.stringify(player.cards, null, 2))
    notifications.show({ message: 'Card data copied as JSON', color: 'ember' })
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
          Card levels for the account selected in the top bar
        </Text>
      </Box>

      {!user || myClans.length === 0 ? (
        <Stack gap="md" align="center" mt="xl" ta="center">
          <Text size="sm" c="dimmed">
            {user ? "Add a TT2 API token on your account page and it'll sync automatically." : 'Sign in and add a TT2 API token to see your cards.'}
          </Text>
          <Button component={Link} to="/account" color="ember">
            Go to account
          </Button>
        </Stack>
      ) : (
        <>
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

              <Group gap="xs" mt="lg">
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
            </Box>
          )}
        </>
      )}
    </Stack>
  )
}
