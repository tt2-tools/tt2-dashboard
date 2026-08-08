import { Group, Paper, Stack, Text } from "@mantine/core"
import { IconSkull } from "@tabler/icons-react"
import titans from '../../assets/titan.json'
import titanLayouts from '../../assets/titanLayout.json'
import { PART_KEY_TO_IMAGE_KEY, PART_KEYS, PART_INFO, HITBOX_PAINT_ORDER } from '../../types/titan'
import type { PartKey, TitanName, TitanParts, TitanLayout } from '../../types/titan'

type TitanProps = {
    name: TitanName
    parts: TitanParts
    onTogglePart: (key: PartKey, field: 'disabled' | 'cursed') => void
}

const layouts = titanLayouts as Record<TitanName, TitanLayout>

const EMBER = 'var(--mantine-color-ember-5)'
const CURSED = 'var(--mantine-color-cursed-4)'

export default function Titan({ name, parts, onTogglePart }: TitanProps) {
    const layout = layouts[name]
    const titan = titans.find((e) => e.name === name)
    if (!titan || !layout) return null

    const disabledCount = PART_KEYS.filter((key) => parts[key].disabled).length

    return (
        <Paper className="titan-card" p="sm" radius="md">
            <Stack gap="xs">
                <Group justify="space-between" align="baseline">
                    <Text ff="Teko, sans-serif" fw={600} fz={24} lh={1} tt="uppercase" style={{ letterSpacing: 0.5 }}>
                        {name}
                    </Text>
                    <Text size="xs" c="dimmed">
                        {disabledCount}/{PART_KEYS.length} down
                    </Text>
                </Group>

                <Group gap={4} role="img" aria-label={`${name} part status`}>
                    {PART_KEYS.map((key) => {
                        const state = parts[key]
                        const background = state.cursed
                            ? CURSED
                            : state.disabled
                              ? 'var(--mantine-color-dark-4)'
                              : EMBER
                        return (
                            <span
                                key={key}
                                title={`${PART_INFO[key].label}: ${state.cursed ? 'cursed' : state.disabled ? 'down' : 'active'}`}
                                style={{
                                    width: 18,
                                    height: 5,
                                    borderRadius: 2,
                                    background,
                                    opacity: state.disabled && !state.cursed ? 0.7 : 1,
                                }}
                            />
                        )
                    })}
                </Group>

                <svg
                    viewBox={`0 0 ${layout.canvas.width} ${layout.canvas.height}`}
                    style={{ width: "100%", maxWidth: 400, display: "block" }}
                >
                    {HITBOX_PAINT_ORDER.map((key) => (
                        <image
                            key={key}
                            href={titan.part[PART_KEY_TO_IMAGE_KEY[key] as keyof typeof titan.part]}
                            x={0}
                            y={0}
                            width={layout.canvas.width}
                            height={layout.canvas.height}
                            style={{
                                pointerEvents: "none",
                                filter: parts[key].disabled
                                    ? "grayscale(70%) brightness(45%) contrast(105%)"
                                    : undefined,
                            }}
                        />
                    ))}
                    {HITBOX_PAINT_ORDER.map((key) => {
                        const zone = layout.hitZones[key]
                        const state = parts[key]

                        return (
                            <rect
                                key={key}
                                className="part-hitbox"
                                data-state={state.disabled ? 'disabled' : undefined}
                                x={zone.x}
                                y={zone.y}
                                width={zone.width}
                                height={zone.height}
                                fill={state.disabled ? "rgba(10, 8, 6, 0.35)" : "transparent"}
                                style={{ cursor: "pointer" }}
                                onClick={() => onTogglePart(key, 'disabled')}
                                onContextMenu={(e) => {
                                    e.preventDefault()
                                    onTogglePart(key, 'cursed')
                                }}
                            >
                                <title>{`${PART_INFO[key].label} — click: down, right-click: cursed`}</title>
                            </rect>
                        )
                    })}
                    {HITBOX_PAINT_ORDER.filter((key) => parts[key].cursed).map((key) => {
                        // Fixed fraction of canvas width (not zone size) so every badge
                        // renders at the same on-screen size, regardless of which part
                        // it's on or how large that titan's canvas is. Anchored from the
                        // zone's center with a fixed offset rather than its corner —
                        // torso's hitbox is deliberately oversized (it also catches clicks
                        // near the limbs), so corner-anchoring pushed its badge way off
                        // the actual torso artwork.
                        const zone = layout.hitZones[key]
                        const badgeSize = layout.canvas.width * 0.085
                        const offset = badgeSize * 0.6
                        const cx = zone.x + zone.width / 2 + offset
                        const cy = zone.y + zone.height / 2 - offset
                        const iconSize = badgeSize * 0.56

                        return (
                            <g key={key} className="curse-badge" style={{ pointerEvents: "none" }}>
                                <circle cx={cx} cy={cy} r={badgeSize / 2} fill="#1A0F2E" stroke="var(--mantine-color-cursed-4)" strokeWidth={badgeSize * 0.08} />
                                <foreignObject x={cx - iconSize / 2} y={cy - iconSize / 2} width={iconSize} height={iconSize}>
                                    <div style={{ display: "flex", color: "var(--mantine-color-cursed-1)" }}>
                                        <IconSkull size={iconSize} stroke={2} />
                                    </div>
                                </foreignObject>
                            </g>
                        )
                    })}
                </svg>
            </Stack>
        </Paper>
    )
}
