import type { Stage } from '../../model/types'
import { sketchbook } from './sketchbook'
import { space, sea } from './voyage'
import { handheld } from './handheld'
export const worlds = ['sketchbook', 'space', 'sea', 'handheld'] as const
export const themes = { sketchbook, space, sea, handheld }
export function selectTheme(world: Stage['world'], completed: boolean, requested?: Stage['world']) {
  return themes[completed && requested ? requested : world]
}
