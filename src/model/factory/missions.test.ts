import { describe, expect, it } from 'vitest'
import { goalPicture, missionOpen, missions, reachedGoal, slotMatches, slots } from './missions'
import { run } from './interpreter'
import { validInput } from './program'
import type { Block, ProgramDocument, RunInput } from './types'

const input = (index: number, main: Block[]): RunInput => ({ start: structuredClone(missions[index].start), program: { main, functions: [] } as ProgramDocument, orders: [], target: 0, signals: [] })
const take: Block = { id: 't', type: 'takeBelt' }
const put = (pile: 'leaf' | 'moon' | 'sun', id = 'p'): Block => ({ id, type: 'putPile', pile })
// 각 미션의 모범 풀이: 미션이 허용한 블록만 쓴다
const solutions: Block[][] = [
  [take, put('leaf')],
  [{ id: 'r', type: 'repeat', count: 3, body: [take, put('sun')] }],
  [{ id: 'r', type: 'repeat', count: 3, body: [{ id: 'k', type: 'takePile', pile: 'leaf' }, put('moon')] }],
  [{ id: 'r', type: 'repeat', count: 4, body: [take, { id: 'i', type: 'if', condition: { kind: 'atom', atom: { kind: 'heldShape', shape: '◆' } }, body: [put('leaf', 'a')], else: [put('moon', 'b')] }] }],
  [{ id: 'w', type: 'while', condition: { kind: 'atom', atom: { kind: 'beltHasBoxes' } }, body: [take, put('sun')] }],
]
const types = (list: Block[]): string[] => list.flatMap(b => [b.type, ...('body' in b ? types(b.body) : []), ...(b.type === 'if' && b.else ? types(b.else) : [])])

describe('T101 공장 미션', () => {
  it('모든 미션은 허용한 블록만으로 풀 수 있고, 풀이가 목표에 닿는다', () => {
    expect(solutions).toHaveLength(missions.length)
    missions.forEach((mission, i) => {
      const doc = input(i, solutions[i])
      expect(validInput(doc), mission.id).toBe(true)
      expect(types(solutions[i]).every(type => mission.blocks.includes(type as Block['type'])), mission.id).toBe(true)
      const result = run(doc)
      expect(result.result, mission.id).toBe('ended')
      expect(reachedGoal(result.state, mission.goal), mission.id).toBe(true)
    })
  })
  it('아무것도 안 하거나 다른 더미에 놓으면 목표가 아니다, 집게에 들고 있어도 아니다', () => {
    expect(reachedGoal(run(input(0, [])).state, missions[0].goal)).toBe(false)
    expect(reachedGoal(run(input(0, [take, put('moon')])).state, missions[0].goal)).toBe(false)
    expect(reachedGoal(run(input(0, [take])).state, missions[0].goal)).toBe(false)
  })
  it('스택 미션: 맨 위부터 꺼내므로 순서가 뒤집혀야 목표', () => {
    expect(missions[2].goal.piles.moon).toEqual([...missions[2].start.piles.leaf.map(b => b.shape)].reverse())
  })
  it('목표 그림은 목표 모양 그대로, 미션은 앞 미션을 깨야 열린다', () => {
    expect(goalPicture(missions[3].goal).piles.leaf.map(b => b.shape)).toEqual(['◆', '◆'])
    expect(missionOpen(0, [])).toBe(true)
    expect(missionOpen(1, [])).toBe(false)
    expect(missionOpen(1, ['m1'])).toBe(true)
  })
})

describe('T101c 자리 힌트', () => {
  it('미션의 모범 풀이도 목표에 닿고, 자리 비교는 종류·깊이·더미를 본다', () => {
    missions.forEach((m, i) => {
      const result = run(input(i, structuredClone(m.solution)))
      expect(reachedGoal(result.state, m.goal), m.id).toBe(true)
    })
    const expected = slots(missions[1].solution)
    expect(expected.map(s => `${s.depth}:${s.type}`)).toEqual(['0:repeat', '1:takeBelt', '1:putPile'])
    expect(slotMatches(expected, [])).toEqual(['none', 'none', 'none'])
    expect(slotMatches(expected, slots([{ id: 'r', type: 'repeat', count: 2, body: [take, put('leaf')] }]))).toEqual(['full', 'full', 'type'])
    expect(slotMatches(expected, slots([take, put('sun')]))).toEqual(['none', 'none', 'none'])
    expect(slots(missions[3].solution).filter(s => s.branch === 'else')).toHaveLength(1)
  })
})
