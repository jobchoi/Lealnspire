import type { Block, Condition, Pile, Shape, StartState, State } from './types'

/**
 * T101 공장 미션(잠정): 목표 모습 하나와 그 목표에 필요한 블록만 주는 짧은 과제.
 * 자유 제작(내 작품)은 그대로 두고, 미션은 "무엇을 해야 하는지"를 먼저 보여 준다.
 */
export type Goal = { belt: Shape[]; piles: Record<Pile, Shape[]> }
export type Mission = {
  id: string
  /**
   * T101c: 'slots' = 빈칸 채우기(반복 같은 틀은 주어지고 빈칸에 블록을 넣음), 'free' = 자유롭게 쌓기.
   * palette = 선택 칸 없이 완성된 블록(더미마다 따로). 반복 횟수만 블록 위에서 바꾼다.
   */
  mode: 'slots' | 'free'
  palette: Block[]
  start: StartState
  goal: Goal
  /** 모범 풀이(자리 힌트에 종류·순서만 보여 준다) */
  solution: Block[]
}

let serial = 0
const boxes = (shapes: Shape[]) => shapes.map(shape => ({ id: `mission-box-${++serial}`, shape }))
const start = (belt: Shape[], piles: Partial<Record<Pile, Shape[]>> = {}): StartState =>
  ({ belt: boxes(belt), piles: { leaf: boxes(piles.leaf ?? []), moon: boxes(piles.moon ?? []), sun: boxes(piles.sun ?? []) } })
const goal = (belt: Shape[], piles: Partial<Record<Pile, Shape[]>>): Goal => ({ belt, piles: { leaf: piles.leaf ?? [], moon: piles.moon ?? [], sun: piles.sun ?? [] } })

const take = (): Block => ({ id: 'p', type: 'takeBelt' })
const takeFrom = (pile: Pile): Block => ({ id: 'p', type: 'takePile', pile })
const put = (pile: Pile): Block => ({ id: 'p', type: 'putPile', pile })
const loop = (count: number): Block => ({ id: 'p', type: 'repeat', count, body: [] })
const held = (shape: Shape): Condition => ({ kind: 'atom', atom: { kind: 'heldShape', shape } })
const ifHeld = (shape: Shape): Block => ({ id: 'p', type: 'if', condition: held(shape), body: [], else: [] })
const whileBelt = (): Block => ({ id: 'p', type: 'while', condition: { kind: 'atom', atom: { kind: 'beltHasBoxes' } }, body: [] })

export const missions: Mission[] = [
  { id: 'm1', mode: 'slots', palette: [take(), put('leaf'), put('moon'), put('sun')], start: start(['◆']), goal: goal([], { leaf: ['◆'] }), solution: [{ id: 's1', type: 'takeBelt' }, { id: 's2', type: 'putPile', pile: 'leaf' }] },
  { id: 'm2', mode: 'slots', palette: [take(), put('leaf'), put('moon'), put('sun')], start: start(['○', '○', '○']), goal: goal([], { sun: ['○', '○', '○'] }), solution: [{ id: 's0', type: 'repeat', count: 3, body: [{ id: 's1', type: 'takeBelt' }, { id: 's2', type: 'putPile', pile: 'sun' }] }] },
  // 스택: 맨 위부터 꺼내므로 옮기면 순서가 뒤집힌다(배열은 바닥부터)
  { id: 'm3', mode: 'free', palette: [takeFrom('leaf'), takeFrom('moon'), put('leaf'), put('moon'), put('sun'), loop(3)], start: start([], { leaf: ['◆', '○', '△'] }), goal: goal([], { moon: ['△', '○', '◆'] }), solution: [{ id: 's0', type: 'repeat', count: 3, body: [{ id: 's1', type: 'takePile', pile: 'leaf' }, { id: 's2', type: 'putPile', pile: 'moon' }] }] },
  { id: 'm4', mode: 'free', palette: [take(), put('leaf'), put('moon'), put('sun'), loop(4), ifHeld('◆')], start: start(['◆', '○', '◆', '○']), goal: goal([], { leaf: ['◆', '◆'], moon: ['○', '○'] }), solution: [{ id: 's0', type: 'repeat', count: 4, body: [{ id: 's1', type: 'takeBelt' }, { id: 's3', type: 'if', condition: { kind: 'atom', atom: { kind: 'heldShape', shape: '◆' } }, body: [{ id: 's4', type: 'putPile', pile: 'leaf' }], else: [{ id: 's5', type: 'putPile', pile: 'moon' }] }] }] },
  { id: 'm5', mode: 'free', palette: [take(), put('leaf'), put('moon'), put('sun'), whileBelt()], start: start(['△', '◆', '△', '○', '◆']), goal: goal([], { sun: ['△', '◆', '△', '○', '◆'] }), solution: [{ id: 's0', type: 'while', condition: { kind: 'atom', atom: { kind: 'beltHasBoxes' } }, body: [{ id: 's1', type: 'takeBelt' }, { id: 's2', type: 'putPile', pile: 'sun' }] }] },
]

const shapes = (list: { shape: Shape }[]) => list.map(b => b.shape)
/** 끝난 모습이 목표와 같은지(집게는 비어 있어야 한다) */
export function reachedGoal(state: State, target: Goal): boolean {
  if (state.held) return false
  const same = (a: Shape[], b: Shape[]) => a.length === b.length && a.every((s, i) => s === b[i])
  return same(shapes(state.belt), target.belt) && (['leaf', 'moon', 'sun'] as const).every(p => same(shapes(state.piles[p]), target.piles[p]))
}
/** 목표를 상자 모양으로 그릴 때 쓰는 시작 모습 형태 */
export function goalPicture(target: Goal): StartState {
  let n = 0
  const make = (list: Shape[]) => list.map(shape => ({ id: `goal-box-${++n}`, shape }))
  return { belt: make(target.belt), piles: { leaf: make(target.piles.leaf), moon: make(target.piles.moon), sun: make(target.piles.sun) } }
}
/** 미션이 열렸는지: 앞 미션을 깼어야 한다(첫 미션은 항상) */
export function missionOpen(index: number, cleared: readonly string[]): boolean {
  return index === 0 || cleared.includes(missions[index - 1]?.id ?? '')
}

/** 자리 힌트: 블록을 실행 순서대로 펼친 줄(깊이·종류·더미·안쪽 구분) */
export type Slot = { depth: number; type: Block['type']; pile?: Pile; branch?: 'body' | 'else' }
export function slots(list: Block[], depth = 0, branch?: 'body' | 'else'): Slot[] {
  return list.flatMap(b => [
    { depth, type: b.type, ...('pile' in b ? { pile: b.pile } : {}), ...(branch ? { branch } : {}) },
    ...('body' in b ? slots(b.body, depth + 1, 'body') : []),
    ...(b.type === 'if' && b.else ? slots(b.else, depth + 1, 'else') : []),
  ])
}
/** 각 자리에 같은 종류·같은 깊이의 블록이 있는지(더미 선택까지 맞으면 full) */
export function slotMatches(expected: Slot[], actual: Slot[]): ('full' | 'type' | 'none')[] {
  return expected.map((e, i) => {
    const a = actual[i]
    if (!a || a.type !== e.type || a.depth !== e.depth || a.branch !== e.branch) return 'none'
    return e.pile && a.pile !== e.pile ? 'type' : 'full'
  })
}

/** 빈칸 채우기: 모범 풀이에서 '틀'(반복·만약·동안)은 남기고 나머지 블록 자리를 빈칸으로 */
export function leafCount(list: Block[]): number {
  return list.reduce((n, b) => n + ('body' in b ? leafCount(b.body) + (b.type === 'if' ? leafCount(b.else ?? []) : 0) : 1), 0)
}
/** 빈칸(차례대로)을 채운 프로그램. 빈 칸은 빠진다. id는 자리 번호로 만든다 */
export function fillSlots(solution: Block[], fills: readonly (Block | null)[]): Block[] {
  let n = 0
  const walk = (list: Block[]): Block[] => list.flatMap((b): Block[] => {
    if (!('body' in b)) { const i = n++; const f = fills[i]; return f ? [{ ...structuredClone(f), id: `slot-${i}` }] : [] }
    const copy = structuredClone(b)
    copy.body = walk(b.body)
    if (copy.type === 'if' && b.type === 'if') copy.else = walk(b.else ?? [])
    return [copy]
  })
  return walk(solution)
}
/** 그림 겹치기: 자리마다 지금 상자와 목표 상자를 함께 — 맞으면 ok */
export type CellView = { now?: Shape; goal?: Shape; ok: boolean }
export function overlay(now: Shape[], goalShapes: Shape[]): CellView[] {
  return Array.from({ length: Math.max(now.length, goalShapes.length) }, (_, i) => ({ now: now[i], goal: goalShapes[i], ok: now[i] !== undefined && now[i] === goalShapes[i] }))
}
