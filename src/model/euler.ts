// ALG1 한붓그리기(오일러 경로) [제안·잠정]. 점은 여러 번 지나도 되고, 선은 꼭 한 번씩만 그린다.
// React·DOM에 의존하지 않는 순수 규칙이다.
export type EulerPoint = { x: number; y: number }
export type EulerPuzzle = { id: string; points: EulerPoint[]; edges: [number, number][]; showDegrees?: true }
export type EulerState = { path: number[]; used: boolean[] }
export type EulerStatus = 'empty' | 'drawing' | 'done' | 'stuck'

export const emptyEuler = (puzzle: EulerPuzzle): EulerState => ({ path: [], used: puzzle.edges.map(() => false) })

export function degrees(puzzle: EulerPuzzle): number[] {
  const result = puzzle.points.map(() => 0)
  for (const [a, b] of puzzle.edges) { result[a]++; result[b]++ }
  return result
}
export const oddPoints = (puzzle: EulerPuzzle) => degrees(puzzle).flatMap((degree, index) => degree % 2 ? [index] : [])

function connected(puzzle: EulerPuzzle): boolean {
  const touched = degrees(puzzle).flatMap((degree, index) => degree ? [index] : [])
  if (!touched.length) return true
  const seen = new Set([touched[0]])
  const queue = [touched[0]]
  while (queue.length) {
    const point = queue.shift()!
    for (const [a, b] of puzzle.edges) {
      const next = a === point ? b : b === point ? a : -1
      if (next >= 0 && !seen.has(next)) { seen.add(next); queue.push(next) }
    }
  }
  return touched.every(point => seen.has(point))
}
/** 홀수 점이 0개 또는 2개이고 선이 모두 이어져 있으면 한붓에 그릴 수 있다. */
export const drawable = (puzzle: EulerPuzzle) => connected(puzzle) && [0, 2].includes(oddPoints(puzzle).length)

export function start(puzzle: EulerPuzzle, point: number): EulerState {
  if (!Number.isInteger(point) || point < 0 || point >= puzzle.points.length) return emptyEuler(puzzle)
  return { path: [point], used: puzzle.edges.map(() => false) }
}
/** 마지막 점에서 아직 안 그린 선으로 이어진 점이면 선을 긋는다. 아니면 null. */
export function draw(puzzle: EulerPuzzle, state: EulerState, point: number): EulerState | null {
  const last = state.path.at(-1)
  if (last === undefined) return null
  const edge = puzzle.edges.findIndex(([a, b], index) => !state.used[index] && (a === last && b === point || b === last && a === point))
  if (edge < 0) return null
  return { path: [...state.path, point], used: state.used.map((used, index) => used || index === edge) }
}
export function undo(puzzle: EulerPuzzle, state: EulerState): EulerState {
  if (state.path.length <= 1) return emptyEuler(puzzle)
  // 마지막으로 그은 선을 찾으려면 앞에서부터 다시 그린다(같은 두 점 사이 선이 여러 개여도 같은 결과).
  return state.path.slice(1, -1).reduce<EulerState>((next, point) => draw(puzzle, next, point) ?? next, start(puzzle, state.path[0]))
}
export function nextPoints(puzzle: EulerPuzzle, state: EulerState): number[] {
  const last = state.path.at(-1)
  if (last === undefined) return []
  return [...new Set(puzzle.edges.flatMap(([a, b], index) => state.used[index] ? [] : a === last ? [b] : b === last ? [a] : []))]
}
export function status(puzzle: EulerPuzzle, state: EulerState): EulerStatus {
  if (!state.path.length) return 'empty'
  if (state.used.every(Boolean)) return 'done'
  return nextPoints(puzzle, state).length ? 'drawing' : 'stuck'
}

// 점 좌표는 0~4 격자(화면에서 확대). 순서: 쉬운 그림 → 출발점이 중요한 그림 → 불가능한 그림 → 점 세기 → 큰 그림.
const square: EulerPuzzle = { id: 'e-1', points: [{ x: 0.5, y: 0.5 }, { x: 3.5, y: 0.5 }, { x: 3.5, y: 3.5 }, { x: 0.5, y: 3.5 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0]] }
const bowtie: EulerPuzzle = { id: 'e-2', points: [{ x: 0, y: 0.5 }, { x: 0, y: 3.5 }, { x: 2, y: 2 }, { x: 4, y: 0.5 }, { x: 4, y: 3.5 }], edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] }
const house: EulerPuzzle = { id: 'e-3', points: [{ x: 0.5, y: 4 }, { x: 3.5, y: 4 }, { x: 3.5, y: 1.8 }, { x: 0.5, y: 1.8 }, { x: 2, y: 0 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] }
const envelope: EulerPuzzle = { id: 'e-4', points: [{ x: 0.5, y: 0.5 }, { x: 3.5, y: 0.5 }, { x: 3.5, y: 3.5 }, { x: 0.5, y: 3.5 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]] }
const domino: EulerPuzzle = { id: 'e-5', showDegrees: true, points: [{ x: 0, y: 1 }, { x: 2, y: 1 }, { x: 4, y: 1 }, { x: 0, y: 3 }, { x: 2, y: 3 }, { x: 4, y: 3 }], edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] }
const star: EulerPuzzle = { id: 'e-6', points: [0, 1, 2, 3, 4].map(i => ({ x: Math.round((2 + 2 * Math.sin(i * 2 * Math.PI / 5)) * 100) / 100, y: Math.round((2.1 - 2 * Math.cos(i * 2 * Math.PI / 5)) * 100) / 100 })),
  edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] }
export const eulerPuzzles: EulerPuzzle[] = [square, bowtie, house, envelope, domino, star]
