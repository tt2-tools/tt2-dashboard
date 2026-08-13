import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider, createTheme } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { BrowserRouter } from 'react-router-dom'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/charts/styles.css'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext'
import { AccountProvider } from './context/AccountContext'

const theme = createTheme({
  primaryColor: 'ember',
  fontFamily: '"Inter", system-ui, sans-serif',
  headings: {
    fontFamily: '"Teko", "Inter", system-ui, sans-serif',
    fontWeight: '600',
  },
  colors: {
    // Molten/ember — the titans' flame-armor accent, used as the app's primary.
    ember: [
      '#FFF3EC', '#FFDCC7', '#FFC09A', '#FFA06B', '#FF8347',
      '#FF6B2E', '#FF5A1F', '#E04516', '#B8360F', '#8A280A',
    ],
    // Cursed — reserved for the curse debuff state, never used decoratively.
    cursed: [
      '#F5EEFF', '#E3CFFF', '#CBA6FF', '#B26BFF', '#9D4EDD',
      '#8A3AD1', '#7C2FC4', '#6423A6', '#4E1B82', '#391361',
    ],
    // Blue-black tinted replacement for Mantine's neutral dark palette, so
    // every stock component (Paper, AppShell, Select…) inherits the mood.
    dark: [
      '#C7CBD6', '#AEB4C4', '#8B93AA', '#5E6785', '#454E6B',
      '#323A54', '#232A40', '#171B29', '#10131E', '#0A0C14',
    ],
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <MantineProvider theme={theme} defaultColorScheme="dark">
        <Notifications position="top-right" />
        <AuthProvider>
          <AccountProvider>
            <App />
          </AccountProvider>
        </AuthProvider>
      </MantineProvider>
    </BrowserRouter>
  </StrictMode>,
)
