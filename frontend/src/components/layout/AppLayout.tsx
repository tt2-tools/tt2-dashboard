import { Avatar, Box, Select, Text } from '@mantine/core'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { IconHome, IconCards, IconSword, IconUsers, IconUserCircle } from '@tabler/icons-react'
import { useAuth } from '../../context/AuthContext'
import { useAccount } from '../../context/AccountContext'

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: IconHome },
  { to: '/cards', label: 'Cards', icon: IconCards },
  { to: '/raids', label: 'TT2RO Exporter', icon: IconSword },
  { to: '/clan', label: 'Clan', icon: IconUsers },
]

export default function AppLayout() {
  const location = useLocation()
  const { user } = useAuth()
  const { myClans, selectedPlayerCode, setSelectedPlayerCode } = useAccount()
  const accountActive = location.pathname.startsWith('/account')

  return (
    <Box style={{ height: '100vh', display: 'flex' }}>
      <nav className="floating-nav">
        <Box className="floating-nav__brand">
          <Text ff="Teko, sans-serif" fw={600} fz={26} lh={1} c="ember.5">
            TT2
          </Text>
          <Text className="nav-label" size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: 1.5 }}>
            Dashboard
          </Text>
        </Box>

        <Box className="floating-nav__items" style={{ flex: 1 }}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname.startsWith(to)
            return (
              <Link
                key={to}
                to={to}
                className={`floating-nav__item${active ? ' floating-nav__item--active' : ''}`}
              >
                <Icon size={18} stroke={1.5} className="floating-nav__icon" />
                <span className="nav-label">{label}</span>
              </Link>
            )
          })}
        </Box>
      </nav>

      <Box
        component="main"
        style={{
          flex: 1,
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          paddingLeft: 112,
        }}
      >
        <Box style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 24px 0' }}>
          <Box className="floating-topbar">
            {myClans.length > 0 && (
              <Select
                leftSection={<IconUsers size={16} stroke={1.5} />}
                data={myClans.map((c) => ({
                  value: c.player_code,
                  label: `${c.player_name} (${c.clan_name ?? c.clan_code})`,
                }))}
                value={selectedPlayerCode}
                onChange={setSelectedPlayerCode}
                allowDeselect={false}
                comboboxProps={{ width: 260, position: 'bottom-end' }}
                w={230}
              />
            )}

            <Link
              to="/account"
              className={`floating-topbar__account${accountActive ? ' floating-topbar__account--active' : ''}`}
            >
              {user ? (
                <Avatar src={user.avatar_url} radius="xl" size={26} color="ember">
                  {user.discord_username.slice(0, 1).toUpperCase()}
                </Avatar>
              ) : (
                <IconUserCircle size={22} stroke={1.5} />
              )}
              <Text size="sm" fw={600}>
                {user ? user.discord_username : 'Login'}
              </Text>
            </Link>
          </Box>
        </Box>

        <Box className="ambient-ember" style={{ flex: 1, overflowY: 'auto', padding: 'var(--mantine-spacing-lg)' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
