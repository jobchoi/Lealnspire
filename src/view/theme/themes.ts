import type { Stage } from '../../model/types'
import { sketchbook } from './sketchbook'
import { space, sea } from './voyage'
import { handheld } from './handheld'
export const worlds = ['sketchbook', 'space', 'sea', 'handheld'] as const
export const themes = { sketchbook, space, sea, handheld }
export function selectTheme(world: string, completed: boolean, requested?: string) {
  const base = Object.hasOwn(themes, world) ? world as Stage['world'] : 'sketchbook'
  const selected = completed && requested && Object.hasOwn(themes, requested) ? requested as Stage['world'] : base
  return themes[selected]
}
