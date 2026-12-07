import type { Block, Stage } from '../../model/types'

const outline = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const lucide = { package: 'lucide-static', version: '1.86.0', license: 'ISC' } as const

export const iconRegistry = {
  // SVG paths checked against the versioned Tabler mirrors linked below.
  'tabler-rocket': {
    id: 'tabler-rocket', ...outline,
    paths: ['M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3', 'M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3', 'M14 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'],
    source: { package: 'Tabler Icons', name: 'rocket', version: '3.54.0', license: 'MIT', url: 'https://github.com/tabler/tabler-icons/blob/v3.54.0/icons/outline/rocket.svg' },
  },
  'tabler-sailboat': {
    id: 'tabler-sailboat', ...outline,
    paths: ['M2 20a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1', 'M4 18l-1 -3h18l-1 3', 'M11 12h7l-7 -9v9', 'M8 7l-2 5'],
    source: { package: 'Tabler Icons', name: 'sailboat', version: '3.52.0', license: 'MIT', url: 'https://github.com/tabler/tabler-icons/blob/v3.52.0/icons/outline/sailboat.svg' },
  },
  'tabler-robot': {
    id: 'tabler-robot',
    ...outline,
    paths: [
      'M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4',
      'M12 2v2',
      'M9 12v9',
      'M15 12v9',
      'M5 16l4 -2',
      'M15 14l4 2',
      'M9 18h6',
      'M10 8v.01',
      'M14 8v.01',
    ],
    source: { package: 'Tabler Icons', name: 'robot', version: '3.55.0', license: 'MIT' },
  },
  'lucide-rotate-ccw': {
    id: 'lucide-rotate-ccw',
    ...outline,
    paths: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
    source: { ...lucide, name: 'rotate-ccw' },
  },
  'lucide-rotate-cw': {
    id: 'lucide-rotate-cw',
    ...outline,
    paths: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
    source: { ...lucide, name: 'rotate-cw' },
  },
  'lucide-repeat-2': {
    id: 'lucide-repeat-2',
    ...outline,
    paths: ['m2 9 3-3 3 3', 'M13 18H7a2 2 0 0 1-2-2V6', 'm22 15-3 3-3-3', 'M11 6h6a2 2 0 0 1 2 2v10'],
    source: { ...lucide, name: 'repeat-2' },
  },
} as const

export const defaultBlockIcons = {
  forward: 'tabler-robot',
  turnLeft: 'lucide-rotate-ccw',
  turnRight: 'lucide-rotate-cw',
  repeat: 'lucide-repeat-2',
} as const satisfies Partial<Record<Block['type'], keyof typeof iconRegistry>>

type RegisteredBlock = keyof typeof defaultBlockIcons

const worldBlockIcons = {
  sketchbook: defaultBlockIcons,
  space: { ...defaultBlockIcons, forward: 'tabler-rocket' },
  sea: { ...defaultBlockIcons, forward: 'tabler-sailboat' },
  handheld: defaultBlockIcons,
} satisfies Record<Stage['world'], Record<RegisteredBlock, keyof typeof iconRegistry>>

const sketchbookStrokes = {
  forward: '#236bb3',
  turnLeft: '#287a36',
  turnRight: '#287a36',
  repeat: '#b44320',
} satisfies Record<RegisteredBlock, string>

type IconStyle = {
  strokes?: Record<RegisteredBlock, string>
  strokeWidth?: number
  strokeLinecap?: 'round' | 'square'
  strokeLinejoin?: 'round' | 'miter'
}

const worldIconStyles = {
  sketchbook: { strokes: sketchbookStrokes },
  space: {},
  sea: {},
  handheld: { strokeLinecap: 'square', strokeLinejoin: 'miter' },
} satisfies Record<Stage['world'], IconStyle>

export function getBlockIcon(name: string, world?: string) {
  if (!Object.hasOwn(defaultBlockIcons, name)) return

  const block = name as RegisteredBlock
  const knownWorld = world && Object.hasOwn(worldBlockIcons, world) ? world as Stage['world'] : undefined
  const icons = knownWorld ? worldBlockIcons[knownWorld] : defaultBlockIcons
  const style: IconStyle = knownWorld ? worldIconStyles[knownWorld] : {}
  const icon = iconRegistry[icons[block]]
  return {
    ...icon,
    stroke: style.strokes?.[block] ?? icon.stroke,
    strokeWidth: style.strokeWidth ?? icon.strokeWidth,
    strokeLinecap: style.strokeLinecap ?? icon.strokeLinecap,
    strokeLinejoin: style.strokeLinejoin ?? icon.strokeLinejoin,
  }
}
