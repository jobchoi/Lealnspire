import { describe, expect, it } from 'vitest'
import { degrees, draw, drawable, emptyEuler, eulerPuzzles, nextPoints, oddPoints, start, status, undo, type EulerPuzzle, type EulerState } from './euler'

// 모든 출발점·선택을 끝까지 따라가 한붓그리기가 되는 출발점을 센다.
function solvableStarts(puzzle: EulerPuzzle): number[] {
  const search = (state: EulerState): boolean => status(puzzle, state) === 'done' || nextPoints(puzzle, state).some(p => search(draw(puzzle, state, p)!))
  return puzzle.points.flatMap((_, i) => search(start(puzzle, i)) ? [i] : [])
}

describe('ALG1 한붓그리기 규칙', () => {
  it('선 개수(차수)와 홀수 점을 센다', () => {
    const house = eulerPuzzles.find(p => p.id === 'e-3')!
    expect(degrees(house)).toEqual([3, 3, 4, 4, 2])
    expect(oddPoints(house)).toEqual([0, 1])
  })
  it('퍼즐 구성: 그릴 수 있는 그림 5개, 불가능한 봉투 1개', () => {
    expect(eulerPuzzles.map(p => p.id)).toEqual(['e-1', 'e-2', 'e-3', 'e-4', 'e-5', 'e-6'])
    expect(eulerPuzzles.map(drawable)).toEqual([true, true, true, false, true, true])
  })
  it('홀수 점 규칙이 실제 전수 탐색 결과와 같다', () => {
    for (const puzzle of eulerPuzzles) {
      const starts = solvableStarts(puzzle)
      const odd = oddPoints(puzzle)
      if (!drawable(puzzle)) expect(starts).toEqual([])
      else if (odd.length === 2) expect(starts).toEqual(odd)
      else expect(starts).toEqual(puzzle.points.map((_, i) => i))
    }
  })
  it('지붕 있는 집은 위에서 시작하면 막히는 길이 있다(출발점이 중요함)', () => {
    const house = eulerPuzzles[2]
    let state = start(house, 4)
    for (const p of [3, 1, 0, 2]) state = draw(house, state, p)!
    expect(status(house, state)).toBe('drawing')
    state = draw(house, state, 4)!
    expect(status(house, state)).toBe('stuck')
  })
  it('이어지지 않은 점·이미 그린 선은 그을 수 없고, 되돌리기는 마지막 선만 지운다', () => {
    const square = eulerPuzzles[0]
    expect(draw(square, emptyEuler(square), 1)).toBeNull()
    let state = start(square, 0)
    expect(draw(square, state, 2)).toBeNull()
    state = draw(square, state, 1)!
    expect(draw(square, state, 0)).toBeNull()
    state = draw(square, state, 2)!
    expect(undo(square, state)).toEqual(draw(square, start(square, 0), 1))
    expect(undo(square, start(square, 0))).toEqual(emptyEuler(square))
    for (const p of [3, 0]) state = draw(square, state, p)!
    expect(status(square, state)).toBe('done')
  })
  it('같은 두 점 사이 선이 두 개여도 하나씩 그린다', () => {
    const double: EulerPuzzle = { id: 'x', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }], edges: [[0, 1], [1, 0]] }
    let state = draw(double, start(double, 0), 1)!
    expect(status(double, state)).toBe('drawing')
    state = draw(double, state, 0)!
    expect(status(double, state)).toBe('done')
    expect(undo(double, state).used).toEqual([true, false])
  })
  it('떨어진 그림은 홀수 점이 없어도 그릴 수 없다', () => {
    const apart: EulerPuzzle = { id: 'y', points: [0, 1, 2, 3, 4, 5].map(x => ({ x, y: 0 })), edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] }
    expect(drawable(apart)).toBe(false)
  })
})
