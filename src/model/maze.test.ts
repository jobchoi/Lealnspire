import { describe, expect, it } from 'vitest'
import { allStages, isLastStage, mazeStages, playableStages, stageUnit, logicStageId } from './stages'
import { runAll } from './interpreter'
import { isUnlocked, type Progress } from './ProgressRepository'
import { validDocument } from './program'
import { stageLabel } from '../i18n/I18n'
import type { Block, Condition } from './types'

const atom = (a: 'blockedAhead' | 'blockedLeft' | 'blockedRight'): Condition => ({ kind: 'atom', atom: a })
const not = (a: 'blockedAhead' | 'blockedLeft' | 'blockedRight'): Condition => ({ kind: 'not', operand: atom(a) })
const loop = (body: Block[]): Block[] => [{ id: 'o', type: 'repeat', count: 10, body: [{ id: 'i', type: 'repeat', count: 10, body }] }]
const leftHand = loop([{ id: 'if', type: 'if', condition: not('blockedLeft'), body: [{ id: 'l', type: 'turnLeft' }] }, { id: 'w', type: 'while', condition: atom('blockedAhead'), body: [{ id: 'r', type: 'turnRight' }] }, { id: 'f', type: 'forward' }])
const turnOnlyWhenBlocked = (turn: 'turnLeft' | 'turnRight') => loop([{ id: 'w', type: 'while', condition: atom('blockedAhead'), body: [{ id: 't', type: turn }] }, { id: 'f', type: 'forward' }])

describe('ALG1 벽 따라가기 미로', () => {
  it('코스(45+보너스) 뒤에 붙는 선택 퍼즐 3개다', () => {
    expect(mazeStages.map(s => s.id)).toEqual(['m-1', 'm-2', 'm-3'])
    expect(playableStages).toEqual([...allStages, ...mazeStages])
    expect(isLastStage(playableStages.length - 1)).toBe(true)
    expect(isLastStage(playableStages.length - 2)).toBe(false)
  })
  it('오른손 규칙 정답이 모든 미로를 7블록 안에서 통과하고, 왼손 규칙도 통과한다', () => {
    for (const stage of mazeStages) {
      expect(stage.maxBlocks).toBe(7)
      expect(runAll(stage, stage.solution).results.map(r => r.result)).toEqual(stage.variants!.map(() => 'success'))
      expect(runAll(stage, leftHand).result).toBe('success')
      expect(validDocument({ main: stage.solution, functions: [] }, stage.palette, false, true)).toBe(true)
    }
  })
  it('막혔을 때만 도는 코드로는 어느 미로도 다 통과하지 못한다', () => {
    for (const stage of mazeStages) for (const turn of ['turnLeft', 'turnRight'] as const) expect(runAll(stage, turnOnlyWhenBlocked(turn)).result).not.toBe('success')
  })
  it('m-1은 while(막히면 왼쪽)이 빠진 코드로 시작하고 금방 부딪힌다', () => {
    const initial = runAll(mazeStages[0], mazeStages[0].initialProgram!)
    expect(initial.result).toBe('collision')
    expect(initial.results[0].frames.length).toBeLessThan(30)
    expect(mazeStages[1].initialProgram).toBeUndefined()
  })
  it('미로는 논리 조건을 쓰고, 학습 이력 단원은 0이며, 미로 번호로 표시한다', () => {
    expect(logicStageId('m-2') && logicStageId('u6-1') && !logicStageId('u5-1')).toBe(true)
    expect([stageUnit('m-1'), stageUnit('u7-2'), stageUnit('3')]).toEqual([0, 7, 1])
    expect(stageLabel(mazeStages[1], true)).toMatch(/^2\. /)
  })
  it('6단원 마지막 퍼즐을 마치면 첫 미로가 열리고, 다음 미로는 앞 미로를 마쳐야 열린다', () => {
    const first = allStages.length
    const progress = (done: string[]): Progress => ({ version: 1, stages: Object.fromEntries(done.map(id => [id, { completed: true, bestStars: 3, lastProgram: [] }])) })
    expect(isUnlocked(progress([]), first)).toBe(false)
    expect(isUnlocked(progress(['u6-4']), first)).toBe(true)
    expect(isUnlocked(progress(['u6-4']), first + 1)).toBe(false)
    expect(isUnlocked(progress(['u6-4', 'm-1']), first + 1)).toBe(true)
    expect(isUnlocked({ ...progress([]), unlockAll: true }, first + 2)).toBe(true)
  })
})
