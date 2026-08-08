import { Box, Group, Loader, Select, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import Titan from '../components/RaidTitan/RaidTitan'
import { useRaidState } from '../hooks/useRaidState'
import { TIERS, TIER_LABELS, getLevels } from '../utils/raid'
import type { TitanName } from '../types/titan'

export default function RaidStatementPage() {
  const {
    raids,
    status,
    error,
    selectedTier,
    selectedLevel,
    raidInfo,
    raidState,
    handleTierChange,
    handleLevelChange,
    togglePart,
  } = useRaidState()

  if (status === 'loading') {
    return (
      <Stack align="center" py="xl">
        <Loader color="ember" />
      </Stack>
    )
  }

  if (status === 'error') {
    return (
      <Stack align="center" py="xl">
        <Text c="red.4">{error}</Text>
      </Stack>
    )
  }

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="lg">
        <Box>
          <Text size="xs" fw={700} c="ember.5" tt="uppercase" style={{ letterSpacing: 2 }}>
            TT2RO Exporter
          </Text>
          <Title order={2} ff="Teko, sans-serif" fw={600} fz={36} lh={1.1}>
            Raid Statement
          </Title>
          <Text size="sm" c="dimmed">
            Click a part to mark it down · right-click to mark it cursed
          </Text>
        </Box>

        <Group gap="lg">
          <Box>
            <Text size="xs" c="dimmed" tt="uppercase" mb={4} style={{ letterSpacing: 1 }}>
              Tier
            </Text>
            <Select
              data={TIERS.map((t) => ({ value: String(t), label: TIER_LABELS[t] ?? String(t) }))}
              value={String(selectedTier)}
              onChange={handleTierChange}
              color="ember"
              searchable
              allowDeselect={false}
              w={140}
            />
          </Box>
          <Box>
            <Text size="xs" c="dimmed" tt="uppercase" mb={4} style={{ letterSpacing: 1 }}>
              Level
            </Text>
            <Select
              data={getLevels(raids, selectedTier).map(String)}
              value={String(selectedLevel)}
              onChange={handleLevelChange}
              color="ember"
              searchable
              allowDeselect={false}
              w={110}
            />
          </Box>
        </Group>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
        {raidInfo.titans.map((titan) => (
          <Titan
            key={titan.config.id}
            name={titan.config.name as TitanName}
            parts={raidState[titan.config.id]}
            onTogglePart={(key, field) => togglePart(titan.config.id, key, field)}
          />
        ))}
      </SimpleGrid>
    </Stack>
  )
}
