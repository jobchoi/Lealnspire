import type { Atom, Block, Pile, Shape, StartState, State } from './types'

/**
 * T101 공장 미션(잠정): 목표 모습 하나와 그 목표에 필요한 블록만 주는 짧은 과제.
 * 자유 제작(내 작품)은 그대로 두고, 미션은 "무엇을 해야 하는지"를 먼저 보여 준다.
 */
export type Goal = { belt: Shape[]; piles: Record<Pile, Shape[]> }
export type Mission = {
  id: string
  /** 목표를 만들 때 쓰는 블록 종류(팔레트에 이것만 보인다) */
  blocks: Block['type'][]
  /** if·while 조건으로 고를 수 있는 것 */
  atoms?: Atom['kind'][]
  start: StartState
  goal: Goal
}

let serial = 0
const boxes = (shapes: Shape[]) => shapes.map(shape => ({ id: `mission-box-${++serial}`, shape }))
const start = (belt: Shape[], piles: Partial<Record<Pile, Shape[]>> = {}): StartState =>
  ({ belt: boxes(belt), piles: { leaf: boxes(piles.leaf ?? []), moon: boxes(piles.moon ?? []), sun: boxes(piles.sun ?? []) } })
const goal = (belt: Shape[], piles: Partial<Record<Pile, Shape[]>>): Goal => ({ belt, piles: { leaf: piles.leaf ?? [], moon: piles.moon ?? [], sun: piles.sun ?? [] } })

export const missions: Mission[] = [
  { id: 'm1', blocks: ['takeBelt', 'putPile'], start: start(['◆']), goal: goal([], { leaf: ['◆'] }) },
  { id: 'm2', blocks: ['takeBelt', 'putPile', 'repeat'], start: start(['○', '○', '○']), goal: goal([], { sun: ['○', '○', '○'] }) },
  // 스택: 맨 위부터 꺼내므로 옮기면 순서가 뒤집힌다(배열은 바닥부터)
  { id: 'm3', blocks: ['takePile', 'putPile', 'repeat'], start: start([], { leaf: ['◆', '○', '△'] }), goal: goal([], { moon: ['△', '○', '◆'] }) },
  { id: 'm4', blocks: ['takeBelt', 'putPile', 'repeat', 'if'], atoms: ['heldShape'], start: start(['◆', '○', '◆', '○']), goal: goal([], { leaf: ['◆', '◆'], moon: ['○', '○'] }) },
  { id: 'm5', blocks: ['takeBelt', 'putPile', 'while'], atoms: ['beltHasBoxes', 'beltEmpty'], start: start(['△', '◆', '△', '○', '◆']), goal: goal([], { sun: ['△', '◆', '△', '○', '◆'] }) },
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
