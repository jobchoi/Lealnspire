import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BoltController } from './BoltController'
import { boltKey, historyKey, progressV4Key, ProgressRepository } from '../model/ProgressRepository'
import type { BoltBlock } from '../model/bolt'

const memory = () => {
  const data = new Map<string, string>()
  return { data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value) }, removeItem: (key: string) => { data.delete(key) } }
}
const shape = (program: BoltBlock[]): unknown[] => program.map(block => block.type === 'repeat' ? [block.count, ...shape(block.body)] : block.type)
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('볼트 길찾기 조작', () => {
  it('고른 블록 뒤에 넣고, 순서를 바꾸고, 되돌린다', () => {
    const c = new BoltController(new ProgressRepository(memory()))
    c.add('up'); c.add('right')
    c.select(c.getSnapshot().program[0].id); c.add('down')
    expect(shape(c.getSnapshot().program)).toEqual(['up', 'down', 'right'])
    c.move(c.getSnapshot().program[2].id, -1)
    expect(shape(c.getSnapshot().program)).toEqual(['up', 'right', 'down'])
    c.remove(c.getSnapshot().program[0].id); c.undo(); c.undo()
    expect(shape(c.getSnapshot().program)).toEqual(['up', 'down', 'right'])
  })
  it('반복은 쓰는 단계에서만, 안팎을 분명히 나눠 넣고 두 겹까지만 된다', () => {
    const c = new BoltController(new ProgressRepository(memory()))
    c.add('repeat'); expect(c.getSnapshot().program).toEqual([])
    c.open(7); c.add('repeat'); c.add('down'); c.add('right'); c.leaveRepeat(); c.add('down')
    expect(shape(c.getSnapshot().program)).toEqual([[3, 'down', 'right'], 'down'])
    const loop = c.getSnapshot().program[0].id
    c.changeCount(loop, 1); c.changeCount(loop, -1); c.changeCount(loop, -1); c.changeCount(loop, -1)
    expect(shape(c.getSnapshot().program)[0]).toEqual([2, 'down', 'right'])
    c.select(loop); c.add('repeat'); c.add('repeat')
    expect(JSON.stringify(shape(c.getSnapshot().program)).match(/\[\d/g)).toHaveLength(2)
  })
  it('실행하면 별을 저장하고, 새로 열어도 별과 블록이 남는다. 퍼즐 기록은 건드리지 않는다', () => {
    const storage = memory()
    storage.data.set(progressV4Key, 'keep'); storage.data.set(historyKey, 'keep')
    const repository = new ProgressRepository(storage)
    const before = [storage.data.get(progressV4Key), storage.data.get(historyKey)]
    const c = new BoltController(repository)
    for (let i = 0; i < 4; i++) c.add('right')
    c.play(); c.add('up'); vi.runAllTimers()
    expect(c.getSnapshot()).toMatchObject({ finished: true, playing: false, earned: 3 })
    const again = new BoltController(new ProgressRepository(storage)).getSnapshot()
    expect(again.record.stars).toEqual({ 0: 3 })
    expect(shape(again.program)).toEqual(['right', 'right', 'right', 'right'])
    expect([storage.data.get(progressV4Key), storage.data.get(historyKey)]).toEqual(before)
    expect(repository.clear()).toBe(true)
    expect(storage.data.has(boltKey)).toBe(false)
  })
  it('한 칸씩 보고, 멈췄다 이어 가고, 나가면 멈춘다', () => {
    const c = new BoltController(new ProgressRepository(memory()))
    c.step(); expect(c.getSnapshot().run).toBeUndefined()
    c.add('right'); c.add('right'); c.add('right')
    c.step(); expect(c.getSnapshot()).toMatchObject({ frame: 0, playing: false })
    c.play(); vi.advanceTimersToNextTimer(); c.pause()
    const paused = c.getSnapshot().frame
    expect(paused).toBeGreaterThan(0)
    vi.runAllTimers(); expect(c.getSnapshot().frame).toBe(paused)
    c.play(); c.dispose(); const left = c.getSnapshot().frame
    vi.runAllTimers(); expect(c.getSnapshot().frame).toBe(left)
  })
  it('더 새 버전의 기록은 덮어쓰지 않는다', () => {
    const storage = memory(); storage.data.set(boltKey, '{"version":2,"stars":{}}')
    new BoltController(new ProgressRepository(storage)).add('up')
    expect(storage.data.get(boltKey)).toBe('{"version":2,"stars":{}}')
  })
})
