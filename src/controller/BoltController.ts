import { Observable } from './Observable'
import { boltLevels, boltLimits, boltStars, countBolt, locateBolt, nextBoltId, runBolt, type BoltBlock, type BoltDirection, type BoltRecord, type BoltRun } from '../model/bolt'

export type BoltStore = { getBolt(): BoltRecord; saveBolt(record: BoltRecord): void }
/** 새 블록이 들어갈 자리: parent 반복(없으면 맨 바깥)의 index번째 */
export type BoltCursor = { parent?: number; index: number }
export type BoltState = {
  level: number; program: BoltBlock[]; cursor: BoltCursor; selected?: number; canUndo: boolean
  run?: BoltRun; frame: number; playing: boolean; finished: boolean; earned?: number; full: boolean; record: BoltRecord
}
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export class BoltController extends Observable<BoltState> {
  private readonly store: BoltStore
  private timer?: ReturnType<typeof setTimeout>
  private undoStack: BoltBlock[][] = []
  constructor(store: BoltStore) {
    const record = store.getBolt()
    super(BoltController.opened(record, record.last))
    this.store = store
  }
  private static opened(record: BoltRecord, level: number): BoltState {
    const program = clone(record.programs[level] ?? [])
    return { level, program, cursor: { index: program.length }, canUndo: false, frame: -1, playing: false, finished: false, full: false, record }
  }
  private save(change: Partial<BoltRecord>): BoltRecord {
    const record = { ...this.state.record, ...change }
    this.store.saveBolt(record)
    return record
  }
  private stopTimer() { clearTimeout(this.timer); this.timer = undefined }
  dispose = () => { this.stopTimer(); if (this.state.playing) this.update({ ...this.state, playing: false }) }

  open = (level: number) => {
    if (!boltLevels[level]) return
    this.stopTimer(); this.undoStack = []
    this.update(BoltController.opened(this.save({ last: level }), level))
  }
  next = () => this.open(this.state.level + 1 < boltLevels.length ? this.state.level + 1 : 0)

  // 고치면 실행은 처음으로 돌아간다. 실행 중에는 편집을 받지 않는다.
  private commit(program: BoltBlock[], cursor: BoltCursor, selected?: number) {
    this.stopTimer()
    const record = this.save({ programs: { ...this.state.record.programs, [this.state.level]: program } })
    this.update({ ...this.state, program, cursor, selected, canUndo: this.undoStack.length > 0, run: undefined, frame: -1, playing: false, finished: false, earned: undefined, full: false, record })
  }
  private edit(change: (program: BoltBlock[]) => { cursor: BoltCursor; selected?: number } | undefined) {
    if (this.state.playing) return
    const program = clone(this.state.program)
    const next = change(program)
    if (!next) return
    this.undoStack.push(this.state.program)
    if (this.undoStack.length > 60) this.undoStack.shift()
    this.commit(program, next.cursor, next.selected)
  }
  private listOf(program: BoltBlock[], parent?: number): BoltBlock[] {
    const found = parent === undefined ? undefined : locateBolt(program, parent)
    const block = found?.list[found.index]
    return block?.type === 'repeat' ? block.body : program
  }
  private depth(parent?: number): number { return parent === undefined ? 0 : (locateBolt(this.state.program, parent)?.parents.length ?? 0) + 1 }
  get canRepeat() { return this.depth(this.state.cursor.parent) < boltLimits.depth }

  add = (type: BoltDirection | 'repeat') => {
    if (this.state.playing) return
    if (countBolt(this.state.program) >= boltLimits.blocks) { this.update({ ...this.state, full: true }); return }
    if (type === 'repeat' && (!boltLevels[this.state.level].repeat || !this.canRepeat)) return
    this.edit(program => {
      const { parent, index } = this.state.cursor
      const id = nextBoltId(program)
      this.listOf(program, parent).splice(index, 0, type === 'repeat' ? { id, type, count: 3, body: [] } : { id, type })
      return { cursor: type === 'repeat' ? { parent: id, index: 0 } : { parent, index: index + 1 } }
    })
  }
  /** 블록을 누르면 고르고, 다음 블록은 그 뒤에. 반복을 누르면 그 안 끝에. 다시 누르면 맨 끝으로 */
  select = (id: number) => {
    if (this.state.playing) return
    if (this.state.selected === id) { this.update({ ...this.state, selected: undefined, cursor: { index: this.state.program.length } }); return }
    const found = locateBolt(this.state.program, id)
    if (!found) return
    const block = found.list[found.index]
    this.update({ ...this.state, selected: id, cursor: block.type === 'repeat' ? { parent: id, index: block.body.length } : { parent: found.parents.at(-1), index: found.index + 1 } })
  }
  /** 넣을 자리를 지금 반복 바로 뒤로 */
  leaveRepeat = () => {
    const parent = this.state.cursor.parent
    const found = parent === undefined || this.state.playing ? undefined : locateBolt(this.state.program, parent)
    if (found) this.update({ ...this.state, selected: undefined, cursor: { parent: found.parents.at(-1), index: found.index + 1 } })
  }
  remove = (id: number) => this.edit(program => {
    const found = locateBolt(program, id)
    if (!found) return undefined
    found.list.splice(found.index, 1)
    return { cursor: { parent: found.parents.at(-1), index: found.index } }
  })
  move = (id: number, by: -1 | 1) => this.edit(program => {
    const found = locateBolt(program, id)
    const to = found ? found.index + by : -1
    if (!found || to < 0 || to >= found.list.length) return undefined
    const [block] = found.list.splice(found.index, 1)
    found.list.splice(to, 0, block)
    return { selected: id, cursor: { parent: found.parents.at(-1), index: to + 1 } }
  })
  changeCount = (id: number, by: -1 | 1) => this.edit(program => {
    const found = locateBolt(program, id)
    const block = found?.list[found.index]
    if (block?.type !== 'repeat' || block.count + by < boltLimits.minCount || block.count + by > boltLimits.maxCount) return undefined
    block.count += by
    return { selected: this.state.selected, cursor: this.state.cursor }
  })
  clear = () => { if (this.state.program.length) this.edit(program => { program.length = 0; return { cursor: { index: 0 } } }) }
  undo = () => {
    if (this.state.playing) return
    const program = this.undoStack.pop()
    if (program) this.commit(program, { index: program.length })
  }

  private get interval() { return this.state.record.fast ? 300 : 600 }
  private advance(playing: boolean) {
    const run = this.state.run ?? runBolt(boltLevels[this.state.level], this.state.program)
    const frame = Math.min(this.state.frame + 1, run.frames.length - 1)
    const finished = frame >= run.frames.length - 1
    const state = { ...this.state, run, frame, playing: playing && !finished, finished, selected: undefined }
    if (finished && run.result === 'success') {
      const { level, record } = this.state
      const earned = boltStars(countBolt(this.state.program), boltLevels[level].best)
      this.update({ ...state, earned, record: this.save({ stars: { ...record.stars, [level]: Math.max(earned, record.stars[level] ?? 0) } }) })
    } else this.update(state)
    if (this.state.playing) this.timer = setTimeout(() => this.advance(true), this.interval)
  }
  private get runnable() { return runBolt(boltLevels[this.state.level], this.state.program).frames.length > 0 }
  play = () => {
    if (this.state.playing || !this.runnable) return
    this.stopTimer()
    if (this.state.finished) this.reset()
    this.update({ ...this.state, playing: true, selected: undefined })
    this.timer = setTimeout(() => this.advance(true), 150)
  }
  pause = () => { this.stopTimer(); this.update({ ...this.state, playing: false }) }
  step = () => {
    if (this.state.playing || !this.runnable) return
    if (this.state.finished) this.reset()
    this.advance(false)
  }
  reset = () => { this.stopTimer(); this.update({ ...this.state, run: undefined, frame: -1, playing: false, finished: false, earned: undefined }) }
  closeResult = () => this.update({ ...this.state, earned: undefined })

  toggleCode = () => this.update({ ...this.state, record: this.save({ code: !this.state.record.code }) })
  setLanguage = (lang: BoltRecord['lang']) => this.update({ ...this.state, record: this.save({ lang }) })
  setFast = (fast: boolean) => this.update({ ...this.state, record: this.save({ fast }) })
}
