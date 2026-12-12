import { cellKey, GridModel } from './grid'
import type { Dir, Position, Stage } from './types'

// T99: one-block "ghost" preview shown before a block is run (no effect on the program or score).
export type PreviewBlock = 'forward' | 'turnLeft' | 'turnRight'
export type PreviewStep = { type: PreviewBlock; from: Position; fromDir: Dir; pos: Position; dir: Dir; bump: boolean }

const directions: Dir[] = ['N', 'E', 'S', 'W']
export const directionOffsets: Record<Dir, readonly [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }
export const isPreviewBlock = (type: string): type is PreviewBlock => type === 'forward' || type === 'turnLeft' || type === 'turnRight'

export function previewStep(stage: Stage, type: PreviewBlock, position?: Position, direction?: Dir): PreviewStep {
  const grid = GridModel.parseGrid(stage.grid)
  const from = position ?? grid.start
  const fromDir = direction ?? stage.startDir
  if (type !== 'forward') {
    const dir = directions[(directions.indexOf(fromDir) + (type === 'turnRight' ? 1 : 3)) % 4]
    return { type, from, fromDir, pos: from, dir, bump: false }
  }
  const [dx, dy] = directionOffsets[fromDir]
  const next = { x: from.x + dx, y: from.y + dy }
  const blocked = next.x < 0 || next.y < 0 || next.x >= grid.width || next.y >= grid.height || grid.walls.has(cellKey(next))
  return { type, from, fromDir, pos: blocked ? from : next, dir: fromDir, bump: blocked }
}
