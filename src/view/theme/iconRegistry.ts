import type { Block } from '../../model/types'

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

export function getDefaultBlockIcon(name: string) {
  if (Object.hasOwn(defaultBlockIcons, name)) {
    return iconRegistry[defaultBlockIcons[name as keyof typeof defaultBlockIcons]]
  }
}
