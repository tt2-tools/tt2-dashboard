import { Box, Text } from '@mantine/core'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { IconHome, IconCards, IconSword, IconUsers } from '@tabler/icons-react'

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: IconHome },
  { to: '/cards', label: 'Cards', icon: IconCards },
  { to: '/raids', label: 'TT2RO Exporter', icon: IconSword },
  { to: '/clan', label: 'Clan', icon: IconUsers },
]

export default function AppLayout() {
  const location = useLocation()

  return (
    <Box style={{ minHeight: '100vh', display: 'flex' }}>
      <nav className="floating-nav">
        <Box className="floating-nav__brand">
          <Text ff="Teko, sans-serif" fw={600} fz={26} lh={1} c="ember.5">
            TT2
          </Text>
          <Text className="nav-label" size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: 1.5 }}>
            Dashboard
          </Text>
        </Box>

        <Box className="floating-nav__items">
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

      <Box component="main" className="ambient-ember" style={{ flex: 1, padding: 'var(--mantine-spacing-lg)', paddingLeft: 112 }}>
        <Outlet />
      </Box>
    </Box>
  )
}
