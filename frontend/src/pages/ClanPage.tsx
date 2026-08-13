import { useEffect, useState } from 'react'
import { Box, Button, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAccount } from '../context/AccountContext'
import { getClanPlayers } from '../api/account'
import type { Player } from '../types/api'

export default function ClanPage() {
  const { user, status: authStatus } = useAuth()
  const { myClans, selected } = useAccount()

  const [roster, setRoster] = useState<Player[]>([])
  const [rosterStatus, setRosterStatus] = useState<'idle' | 'loading' | 'error'>('idle')

  useEffect(() => {
    if (!selected) {
      setRoster([])
      return
    }
    let cancelled = false
    setRosterStatus('loading')
    getClanPlayers(selected.clan_code)
      .then((data) => {
        if (!cancelled) {
          setRoster(data)
          setRosterStatus('idle')
        }
      })
      .catch(() => {
        if (!cancelled) setRosterStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [selected])

  if (authStatus === 'loading') {
    return (
      <Stack align="center" mt="xl">
        <Loader color="ember" />
      </Stack>
    )
  }

  if (!user) {
    return (
      <Stack gap="md" align="center" mt="xl" ta="center">
        <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
          Sign in to see your clan
        </Title>
        <Text size="sm" c="dimmed">
          Connect your Discord account and add a TT2 API token to see a dashboard for your clan(s).
        </Text>
        <Button component={Link} to="/account" color="ember">
          Go to account
        </Button>
      </Stack>
    )
  }

  if (myClans.length === 0) {
    return (
      <Stack gap="md" align="center" mt="xl" ta="center">
        <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
          No clan yet
        </Title>
        <Text size="sm" c="dimmed">
          Add a TT2 API token on your account page and it'll sync automatically.
        </Text>
        <Button component={Link} to="/account" color="ember">
          Add a token
        </Button>
      </Stack>
    )
  }

  return (
    <Stack gap="xl">
      <Box>
        <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 2 }}>
          My clan
        </Text>
        <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
          {selected?.clan_name ?? selected?.clan_code}
        </Title>
        <Text size="sm" c="dimmed">
          Switch accounts from the top bar
        </Text>
      </Box>

      <Box className="card-menu">
        <Title order={3} ff="Teko, sans-serif" fw={600} fz={26} mb="md">
          Roster
        </Title>
        {rosterStatus === 'loading' && <Loader color="ember" />}
        {rosterStatus === 'error' && <Text c="red.4">Failed to load roster</Text>}
        {rosterStatus === 'idle' && (
          <Stack gap={4}>
            {roster.map((p) => (
              <Group key={p.player_code} justify="space-between">
                <Text size="sm">{p.name}</Text>
                <Text size="xs" c="dimmed">
                  {p.player_code}
                </Text>
              </Group>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  )
}
