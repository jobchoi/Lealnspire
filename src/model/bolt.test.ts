import { describe, expect, it } from 'vitest'
import { boltCode, boltLevels, boltLimits, boltStars, countBolt, emptyBoltRecord, nextBoltId, parseBoltRecord, runBolt, validBoltProgram, type BoltBlock, type BoltDirection } from './bolt'

let id = 0
const names: Record<string, BoltDirection> = { U: 'up', D: 'down', L: 'left', R: 'right' }
const go = (text: string): BoltBlock[] => Array.from(text).map(key => ({ id: ++id, type: names[key] }))
const loop = (count: number, text: string): BoltBlock => ({ id: ++id, type: 'repeat', count, body: go(text) })
const solutions: BoltBlock[][] = [go('RRRR'), go('DDRRR'), go('UURRDDRR'), go('LLLUUL'), go('DDUURRR'), go('UURRLLLLDDD'),
  [loop(7, 'R')], [loop(3, 'DR'), ...go('D')], [loop(3, 'U'), loop(4, 'R'), loop(3, 'D')], [loop(6, 'R'), ...go('DD'), loop(6, 'L')]]

describe('볼트 길찾기', () => {
  it('10단계 모두 목표 블록 수로 풀리고 별 3개다', () => {
    expect(solutions).toHaveLength(boltLevels.length)
    boltLevels.forEach((level, index) => {
      expect(runBolt(level, solutions[index]).result, `${index + 1}단계`).toBe('success')
      expect(countBolt(solutions[index]), `${index + 1}단계 블록 수`).toBe(level.best)
      expect(boltStars(countBolt(solutions[index]), level.best)).toBe(3)
    })
  })
  it('상자에 부딪히면 그 블록에서 멈춘다', () => {
    const program = go('RD')
    const run = runBolt(boltLevels[0], program)
    expect(run.result).toBe('crash')
    expect(run.frames.at(-1)).toMatchObject({ event: 'crash', blockId: program[1].id })
    expect(run.frames.at(-1)?.pos).toEqual(run.frames[0].pos)
  })
  it('배터리가 남으면 기지에 닿아도 끝나지 않는다', () => {
    const run = runBolt(boltLevels[4], go('RRR'))
    expect(run.frames.at(-1)?.event).toBe('locked')
    expect(run.result).toBe('batteries')
    expect(runBolt(boltLevels[0], go('R')).result).toBe('notThere')
  })
  it('겹친 반복도 실행 단계 상한 안에서 끝난다', () => {
    const body: BoltBlock[] = go('RLRLRLRLRLRLRLRL')
    const nested: BoltBlock[] = [{ id: 9001, type: 'repeat', count: 9, body: [{ id: 9002, type: 'repeat', count: 9, body }] }]
    const run = runBolt(boltLevels[0], nested)
    expect(run.result).toBe('tooLong')
    expect(run.frames).toHaveLength(boltLimits.steps)
  })
  it('별은 목표 이하 3, 3개 초과까지 2, 그 밖 1', () => {
    expect([4, 5, 7, 8].map(count => boltStars(count, 4))).toEqual([3, 2, 2, 1])
  })
  it('파이썬·자바스크립트 코드로 바꾼다', () => {
    const text = (program: BoltBlock[], lang: 'py' | 'js') => boltCode(program, lang).map(line => line.tokens.map(token => token.text).join(''))
    expect(text([loop(3, 'DR'), ...go('U')], 'py')).toEqual(['for i in range(3):', '    hero.moveDown()', '    hero.moveRight()', 'hero.moveUp()'])
    expect(text([loop(2, 'L')], 'js')).toEqual(['for (let i = 0; i < 2; i++) {', '    hero.moveLeft();', '}'])
    expect(text([loop(2, '')], 'py')).toEqual(['for i in range(2):', '    pass'])
  })
  it('새 id는 반복 안까지 본다', () => {
    expect(nextBoltId([{ id: 2, type: 'repeat', count: 2, body: [{ id: 7, type: 'up' }] }])).toBe(8)
    expect(nextBoltId([])).toBe(1)
  })
  it('손상된 기록은 그 칸만 버린다', () => {
    const good: BoltBlock[] = [{ id: 1, type: 'right' }]
    expect(parseBoltRecord({ version: 1, last: 99, stars: { 0: 3, 1: 9, 77: 2 }, programs: { 0: good, 1: [{ id: 1, type: 'jump' }] }, code: false, lang: 'js', fast: true }))
      .toEqual({ version: 1, last: 0, stars: { 0: 3 }, programs: { 0: good }, code: false, lang: 'js', fast: true })
    for (const bad of [null, 'x', [], { version: 2 }]) expect(parseBoltRecord(bad)).toEqual(emptyBoltRecord())
    expect(validBoltProgram([{ id: 1, type: 'repeat', count: 99, body: [] }])).toBe(false)
    expect(validBoltProgram([{ id: 1, type: 'up' }, { id: 1, type: 'up' }])).toBe(false)
  })
})
