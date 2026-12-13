import { describe, expect, it } from 'vitest'
import { fillSlots, goalPicture, leafCount, missionOpen, missions, overlay, reachedGoal, slotMatches, slots } from './missions'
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
      expect(types(solutions[i]).every(type => mission.palette.some(p => p.type === type) || (mission.mode === 'slots' && mission.solution.some(b => b.type === type))), mission.id).toBe(true)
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

describe('T101c 빈칸 채우기·그림 겹치기', () => {
  it('빈칸 수는 틀을 뺀 블록 수, 다 채우면 모범 풀이와 같은 결과, 빈칸은 빠진다', () => {
    const m2 = missions[1]
    expect(leafCount(m2.solution)).toBe(2)
    expect(leafCount(missions[3].solution)).toBe(3)
    const full = fillSlots(m2.solution, [m2.palette[0], m2.palette[3]])
    expect(reachedGoal(run(input(1, full)).state, m2.goal)).toBe(true)
    expect(fillSlots(m2.solution, [null, null])).toEqual([{ ...m2.solution[0], body: [] }])
    expect(fillSlots(missions[0].solution, [missions[0].palette[0], null]).map(b => b.type)).toEqual(['takeBelt'])
  })
  it('미션 팔레트 블록은 선택 칸 없이 완성된 블록이고, 빈칸 미션은 팔레트만으로 채울 수 있다', () => {
    for (const m of missions) {
      expect(m.palette.length).toBeGreaterThan(1)
      if (m.mode === 'slots') expect(slots(m.solution).filter(s => !['repeat', 'if', 'while'].includes(s.type)).every(s => m.palette.some(p => p.type === s.type && (!('pile' in p) || p.pile === s.pile)))).toBe(true)
    }
  })
  it('겹친 그림: 자리마다 지금·목표, 같으면 ok', () => {
    expect(overlay(['◆'], ['◆', '○'])).toEqual([{ now: '◆', goal: '◆', ok: true }, { now: undefined, goal: '○', ok: false }])
    expect(overlay(['△'], [])).toEqual([{ now: '△', goal: undefined, ok: false }])
  })
})
