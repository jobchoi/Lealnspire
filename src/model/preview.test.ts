import { describe, expect, it } from 'vitest'
import { previewStep } from './preview'
import type { Stage } from './types'

const stage = { id: 'p', title: 'p', grid: ['S.#', '...', '..G'], startDir: 'E' } as unknown as Stage

describe('previewStep (T99 ghost preview)', () => {
  it('turns in place without moving', () => {
    expect(previewStep(stage, 'turnRight')).toMatchObject({ pos: { x: 0, y: 0 }, dir: 'S', bump: false })
    expect(previewStep(stage, 'turnLeft')).toMatchObject({ pos: { x: 0, y: 0 }, dir: 'N', bump: false })
    expect(previewStep(stage, 'turnLeft', { x: 1, y: 1 }, 'N')).toMatchObject({ pos: { x: 1, y: 1 }, dir: 'W', from: { x: 1, y: 1 }, fromDir: 'N' })
  })
  it('moves one cell forward in the facing direction', () => {
    expect(previewStep(stage, 'forward')).toMatchObject({ pos: { x: 1, y: 0 }, dir: 'E', bump: false })
    expect(previewStep(stage, 'forward', { x: 1, y: 1 }, 'S')).toMatchObject({ pos: { x: 1, y: 2 }, bump: false })
  })
  it('stays and bumps at walls and map edges', () => {
    expect(previewStep(stage, 'forward', { x: 1, y: 0 }, 'E')).toMatchObject({ pos: { x: 1, y: 0 }, bump: true })
    expect(previewStep(stage, 'forward', { x: 0, y: 0 }, 'N')).toMatchObject({ pos: { x: 0, y: 0 }, bump: true })
  })
})
