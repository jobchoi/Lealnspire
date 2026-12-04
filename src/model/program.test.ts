import { describe, expect, it } from 'vitest'
import { FunctionProgram, addBlock, countBlocks, MAX_PROGRAM_BLOCKS, moveBlock } from './program'
import type { Program } from './types'

it('반복 몸체를 포함해 10개까지 추가하고 초과하는 트리 추가를 거부한다', () => {
  const nine: Program = [{ id: 'r', type: 'repeat', count: 3, body: Array.from({ length: 8 }, (_, i) => ({ id: String(i), type: 'forward' })) }]
  const full = addBlock(nine, { id: 'last', type: 'forward' }, [0])
  expect(countBlocks(full)).toBe(MAX_PROGRAM_BLOCKS)
  expect(addBlock(full, { id: 'extra', type: 'forward' }, [0])).toBe(full)
  expect(addBlock(nine, { id: 'extra', type: 'repeat', count: 2, body: [{ id: 'child', type: 'forward' }] })).toBe(nine)
  expect(countBlocks(nine)).toBe(9)
})
it('앞/뒤 이동은 형제 안에서만 순서를 바꾸며 블록 수를 유지한다', () => {
  const program: Program = [{ id: 'a', type: 'forward' }, { id: 'b', type: 'turnRight' }]
  const moved = moveBlock(program, [1], 'up')
  expect(moved.map(b => b.id)).toEqual(['b', 'a'])
  expect(moveBlock(moved, [0], 'down')).toEqual(program)
  expect(countBlocks(moved)).toBe(2)
})

it('Program owns its tree and returns independent immutable edits', async () => {
  const { Program } = await import('./program')
  const input: import('./types').Program = [{ id: 'r', type: 'repeat', count: 2, body: [] }]
  const original = new Program(input)
  input[0].id = 'changed'
  const edited = original.add({ id: 'f', type: 'forward' }, [0]).setCount([0], 3)
  expect(original.count()).toBe(1)
  expect(edited.count()).toBe(2)
  expect(edited.find('f')).toEqual([0, 0])
  const output = edited.toBlocks(); output[0].id = 'outside'
  expect(edited.find('r')).toEqual([0])
  expect(edited.remove([0, 0]).count()).toBe(1)
})

describe('document placement', () => {
  it('moves by ID between branches and roots, preserving ownership and rejecting cycles', () => {
    const model = new FunctionProgram({
      main: [
        { id: 'first', type: 'forward' },
        { id: 'choice', type: 'if', condition: 'blockedAhead', body: [{ id: 'turn', type: 'turnLeft' }], else: [] },
        { id: 'last', type: 'turnRight' },
      ],
      functions: [{ id: 'fn', icon: 'star', body: [] }],
    })
    expect(model.moveTo('choice', { parentId: 'choice', alternative: true }, 0)).toBe(model)
    expect(model.moveTo('first', { parentId: 'choice', alternative: true }, 1)).toBe(model)
    expect(model.moveTo('first', {}, 1)).toBe(model)
    const branch = model.moveTo('first', { parentId: 'choice', alternative: true }, 0)
    expect(branch.toDocument().main[0]).toMatchObject({ id: 'choice', else: [{ id: 'first' }] })
    const fn = branch.moveTo('first', { functionId: 'fn' }, 0)
    expect(fn.toDocument().functions[0].body).toEqual([{ id: 'first', type: 'forward' }])
    expect(fn.moveTo('first', {}, 2).toDocument().main.map(block => block.id)).toEqual(['choice', 'last', 'first'])
    expect(model.toDocument().main.map(block => block.id)).toEqual(['first', 'choice', 'last'])
    expect(model.moveTo('first', {}, 3).toDocument().main.map(block => block.id)).toEqual(['choice', 'last', 'first'])
  })

  it('inserts at a gap and rejects missing parents, missing else and duplicate IDs', () => {
    const item = { id: 'new', type: 'turnLeft' } as const
    const model = new FunctionProgram({
      main: [{ id: 'choice', type: 'if', condition: 'blockedAhead', body: [{ id: 'step', type: 'forward' }] }],
      functions: [],
    })
    expect(model.addAt(item, { parentId: 'choice' }, 0).toDocument().main[0]).toMatchObject({ body: [item, { id: 'step' }] })
    expect(model.addAt(item, { parentId: 'choice', alternative: true }, 0)).toBe(model)
    expect(model.addAt(item, { parentId: 'missing' }, 0)).toBe(model)
    expect(model.addAt({ ...item, id: 'step' }, {}, 0)).toBe(model)
  })
})
