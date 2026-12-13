import { Observable } from './Observable'
import { degrees, draw, drawable, emptyEuler, eulerPuzzles, nextPoints, start, status, undo, type EulerState, type EulerStatus } from '../model/euler'

// ALG1 한붓그리기 화면 상태. 풀었는지는 이번 방문 동안만 기억한다(잠정, 저장 형식 변경 없음).
export type EulerNotice = 'stuck' | 'done' | 'impossibleRight' | 'impossibleWrong' | 'notNext' | null
export type EulerSnapshot = {
  index: number; state: EulerState; status: EulerStatus; notice: EulerNotice; showDegrees: boolean
  degrees: number[]; next: number[]; solved: boolean[]; tries: number
}
export class EulerController extends Observable<EulerSnapshot> {
  constructor(index = 0, solved: boolean[] = eulerPuzzles.map(() => false)) {
    super(EulerController.snapshot(index, emptyEuler(eulerPuzzles[index]), null, !!eulerPuzzles[index].showDegrees, solved, 0))
  }
  private static snapshot(index: number, state: EulerState, notice: EulerNotice, showDegrees: boolean, solved: boolean[], tries: number): EulerSnapshot {
    const puzzle = eulerPuzzles[index]
    return { index, state, status: status(puzzle, state), notice, showDegrees, degrees: degrees(puzzle), next: nextPoints(puzzle, state), solved, tries }
  }
  get puzzle() { return eulerPuzzles[this.state.index] }
  private set(state: EulerState, notice: EulerNotice = null, extra: Partial<Pick<EulerSnapshot, 'showDegrees' | 'solved' | 'tries'>> = {}) {
    const { index, showDegrees, solved, tries } = { ...this.state, ...extra }
    this.update(EulerController.snapshot(index, state, notice, showDegrees, solved, tries))
  }
  /** 점을 누른다: 처음이면 출발점, 그다음부터는 이어진 점이면 선을 긋는다. */
  tap = (point: number) => {
    const { state, status: current } = this.state
    if (current === 'done' || current === 'stuck' || this.state.notice === 'impossibleRight') return
    if (!state.path.length) { this.set(start(this.puzzle, point)); return }
    const next = draw(this.puzzle, state, point)
    if (!next) { this.set(state, 'notNext'); return }
    const after = status(this.puzzle, next)
    if (after === 'done') this.set(next, 'done', { solved: this.state.solved.map((v, i) => v || i === this.state.index) })
    else if (after === 'stuck') this.set(next, 'stuck', { tries: this.state.tries + 1 })
    else this.set(next)
  }
  undo = () => this.set(undo(this.puzzle, this.state.state))
  retry = () => this.set(emptyEuler(this.puzzle))
  toggleDegrees = () => this.set(this.state.state, this.state.notice === 'notNext' ? null : this.state.notice, { showDegrees: !this.state.showDegrees })
  /** "한붓에 못 그려요" 판단. 정말 불가능한 그림이면 풀린 것으로 친다. */
  impossible = () => {
    if (drawable(this.puzzle)) this.set(this.state.state, 'impossibleWrong')
    else this.set(this.state.state, 'impossibleRight', { solved: this.state.solved.map((v, i) => v || i === this.state.index) })
  }
  open = (index: number) => {
    if (!Number.isInteger(index) || index < 0 || index >= eulerPuzzles.length) return
    this.update(EulerController.snapshot(index, emptyEuler(eulerPuzzles[index]), null, !!eulerPuzzles[index].showDegrees, this.state.solved, 0))
  }
  get hasNext() { return this.state.index < eulerPuzzles.length - 1 }
  next = () => this.open(this.state.index + 1)
}
