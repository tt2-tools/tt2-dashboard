import { useState } from 'react'
import { Avatar, Badge, Box, Button, Group, Loader, Stack, Text, TextInput, Title } from '@mantine/core'
import { IconBrandDiscord, IconPlus, IconRefresh, IconTrash } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { useAuth } from '../context/AuthContext'
import { discordLoginUrl, addTt2Token, removeTt2Token, syncTt2Token } from '../api/auth'

export default function AccountPage() {
  const { user, status, refresh, logout } = useAuth()
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [syncingId, setSyncingId] = useState<string | null>(null)

  const addToken = async () => {
    if (!token.trim()) return
    setBusy(true)
    try {
      await addTt2Token(token.trim())
      setToken('')
      await refresh()
      notifications.show({ message: 'Token ajouté, synchronisation en cours', color: 'ember' })
    } catch (err) {
      notifications.show({ message: err instanceof Error ? err.message : 'Échec de l’ajout du token', color: 'red' })
    } finally {
      setBusy(false)
    }
  }

  const removeToken = async (id: string) => {
    setBusy(true)
    try {
      await removeTt2Token(id)
      await refresh()
      notifications.show({ message: 'Token supprimé', color: 'ember' })
    } catch (err) {
      notifications.show({ message: err instanceof Error ? err.message : 'Échec de la suppression', color: 'red' })
    } finally {
      setBusy(false)
    }
  }

  const syncToken = async (id: string) => {
    setSyncingId(id)
    try {
      await syncTt2Token(id)
      notifications.show({ message: 'Synchronisation lancée', color: 'ember' })
    } catch (err) {
      notifications.show({ message: err instanceof Error ? err.message : 'Échec de la synchronisation', color: 'red' })
    } finally {
      setSyncingId(null)
    }
  }

  if (status === 'loading') {
    return (
      <Stack align="center" mt="xl">
        <Loader color="ember" />
      </Stack>
    )
  }

  if (!user) {
    return (
      <Stack gap="xl" align="center" mt="xl">
        <Box ta="center">
          <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 2 }}>
            Account
          </Text>
          <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
            Sign in
          </Title>
          <Text size="sm" c="dimmed" mt={4}>
            Sign in with Discord to manage your account
          </Text>
        </Box>
        <Button
          component="a"
          href={discordLoginUrl()}
          color="ember"
          size="md"
          leftSection={<IconBrandDiscord size={20} />}
        >
          Login with Discord
        </Button>
      </Stack>
    )
  }

  return (
    <Stack gap="xl" align="center">
      <Box style={{ alignSelf: 'flex-start' }}>
        <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 2 }}>
          Account
        </Text>
        <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
          {user.discord_username}
        </Title>
        <Text size="sm" c="dimmed">
          Manage your account and your TT2 API tokens
        </Text>
      </Box>

      <Box className="card-menu" style={{ width: '100%', maxWidth: 560 }}>
        <Group>
          <Avatar src={user.avatar_url} radius="xl" size={56} color="ember">
            {user.discord_username.slice(0, 1).toUpperCase()}
          </Avatar>
          <div>
            <Text fw={600}>{user.discord_username}</Text>
            <Text size="xs" c="dimmed">
              Signed in with Discord
            </Text>
          </div>
        </Group>

        <Box className="card-menu__well" mt="md">
          <Stack gap="sm">
            <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 1.5 }}>
              TT2 API tokens
            </Text>

            {user.tt2_tokens.length === 0 && (
              <Text size="sm" c="dimmed">
                No token yet — add one below to start syncing your player data.
              </Text>
            )}

            {user.tt2_tokens.map((t) => (
              <Group key={t.id} justify="space-between" wrap="nowrap">
                <Group gap="xs" wrap="nowrap">
                  <Text size="sm">{t.preview}</Text>
                  {t.player_code ? (
                    <Badge color="ember" variant="light" size="sm">
                      {t.player_code}
                    </Badge>
                  ) : (
                    <Badge color="gray" variant="light" size="sm">
                      syncing…
                    </Badge>
                  )}
                </Group>
                <Group gap={4}>
                  <Button
                    variant="subtle"
                    color="ember"
                    size="xs"
                    px={6}
                    loading={syncingId === t.id}
                    onClick={() => syncToken(t.id)}
                  >
                    <IconRefresh size={14} />
                  </Button>
                  <Button
                    variant="subtle"
                    color="red"
                    size="xs"
                    px={6}
                    disabled={busy}
                    onClick={() => removeToken(t.id)}
                  >
                    <IconTrash size={14} />
                  </Button>
                </Group>
              </Group>
            ))}

            <Group gap="xs" wrap="nowrap" mt="xs">
              <TextInput
                placeholder="Paste a TT2 API token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.currentTarget.value)}
                onKeyDown={(e) => e.key === 'Enter' && addToken()}
                style={{ flex: 1 }}
              />
              <Button
                color="ember"
                disabled={!token.trim() || busy}
                leftSection={<IconPlus size={16} />}
                onClick={addToken}
              >
                Add
              </Button>
            </Group>
          </Stack>
        </Box>
      </Box>

      <Button variant="light" color="ember" onClick={logout}>
        Log out
      </Button>
    </Stack>
  )
}
