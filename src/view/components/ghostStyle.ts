import { directionOffsets, type PreviewStep } from '../../model/preview'
import type { CSSProperties } from 'react'

// T99 ghost preview: CSS start transform for the entry animation (cell-relative units for HTML, user units for SVG).
export function ghostFrom(ghost: PreviewStep, unit: ((dx: number, dy: number) => readonly [number, number]) | 'cell'): string {
  if (ghost.type !== 'forward') return `rotate(${ghost.type === 'turnRight' ? -90 : 90}deg)`
  const [dx, dy] = directionOffsets[ghost.fromDir]
  const k = ghost.bump ? .3 : -1
  if (unit === 'cell') return `translate(calc(${dx * k * 100}% + ${dx * k * 4}px), calc(${dy * k * 100}% + ${dy * k * 4}px))`
  const [x, y] = unit(dx * k, dy * k)
  return `translate(${x}px, ${y}px)`
}
export const ghostStyle = (from: string) => ({ '--ghost-from': from } as CSSProperties)
