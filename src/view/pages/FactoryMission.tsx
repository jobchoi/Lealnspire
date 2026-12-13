import { useEffect, useState, type ReactNode } from 'react'
import type { Block, Box, Pile, Shape, State } from '../../model/factory/types'
import { fillSlots, leafCount, missions, overlay, reachedGoal, type Goal } from '../../model/factory/missions'
import { FactoryEditorController, type FactoryTarget } from '../../controller/FactoryEditorController'
import { FactoryPlaybackController } from '../../controller/FactoryPlaybackController'
import { useController } from '../hooks/useController'
import { t } from '../../i18n/I18n'
import { ConceptDefs } from '../theme/Symbols'
import { PileIcon } from './FactoryPage'
import { factoryObservation } from './factoryObservation'
import './FactoryMission.css'

/**
 * T101c mission screen (A+B): one screen like the puzzle game — scene with the goal drawn as dashed boxes
 * on the left, round complete blocks (no option fields) and the program on the right.
 * Missions in 'slots' mode show the program shape with empty slots; 'free' missions stack blocks freely.
 */
const piles: Pile[] = ['leaf', 'moon', 'sun']
const m = (key: string, params?: Record<string, string | number>) => t(`factory.m.${key}`, params)

function Shape({ shape, ghost = false, ok = false }: { shape: Shape; ghost?: boolean; ok?: boolean }) {
  return <span className={`mission-box${ghost ? ' mission-box--ghost' : ''}${ok ? ' mission-box--ok' : ''}`} aria-hidden="true">
    <svg viewBox="0 0 40 40">{shape === '◆' ? <path d="M20 8 32 20 20 32 8 20Z" fill="currentColor" /> : shape === '○' ? <circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="4" /> : <path d="M20 8 32 31H8Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />}</svg>
  </span>
}
const shapes = (list: Box[]) => list.map(b => b.shape)
const read = (list: Shape[]) => list.join(' ') || m('empty')
/** Station the claw stands over: 0 = belt, 1..3 = piles. */
type Station = 0 | 1 | 2 | 3
function stationOf(block: Block | undefined): Station | null {
  if (!block) return null
  if (block.type === 'takeBelt') return 0
  if (block.type === 'takePile' || block.type === 'putPile') return (piles.indexOf(block.pile) + 1) as Station
  return null
}
/** The story strip, the claw on a rail over four stations (belt + three piles) and the goal drawn as dashed boxes. */
function Scene({ state, goal, at, acting, wrong }: { state: State; goal: Goal; at: Station; acting: boolean; wrong: Pile[] }) {
  return <section className="mission-scene" aria-label={m('scene')}>
    <ol className="mission-story">
      <li><span aria-hidden="true">📦</span>{m('story.belt')}</li>
      <li><span aria-hidden="true">✋</span>{m('story.claw')}</li>
      <li><span aria-hidden="true">🧺</span>{m('story.piles')}</li>
    </ol>
    <div className="mission-rail">
      <div className="mission-claw" style={{ ['--at' as string]: at }} role="group" aria-label={`${m('claw')}: ${state.held?.shape ?? m('empty')}`}>
        <svg aria-hidden="true" viewBox="0 0 60 30"><path d="M30 0v9M15 25 9 13h42l-6 12M9 13l21-4 21 4" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
        {state.held ? <Shape shape={state.held.shape} /> : <span className="mission-claw-empty">{m('clawEmpty')}</span>}
      </div>
    </div>
    <div className="mission-stations">
      <div className={`mission-station${acting && at === 0 ? ' mission-station--acting' : ''}`} role="group" aria-label={`${m('belt')}: ${read(shapes(state.belt))}`}>
        <div className="mission-bin mission-inbox">{state.belt.map((b, i) => <span key={b.id} className="mission-inbox-item">{i === 0 && <small>{m('next')}</small>}<Shape shape={b.shape} /></span>)}</div>
        <strong><span aria-hidden="true">📦</span>{m('belt')}</strong>
      </div>
      {piles.map((p, i) => {
        const cells = overlay(shapes(state.piles[p]), goal.piles[p])
        return <div key={p} className={`mission-station${acting && at === i + 1 ? ' mission-station--acting' : ''}${wrong.includes(p) ? ' mission-station--wrong' : ''}`} role="group" aria-label={`${m(`pile.${p}`)}: ${m('now')} ${read(shapes(state.piles[p]))}, ${m('goal')} ${read(goal.piles[p])}`}>
          <div className="mission-bin">{cells.map((c, j) => c.now ? <Shape key={j} shape={c.now} ok={c.ok} /> : <Shape key={j} shape={c.goal!} ghost />)}</div>
          <strong><PileIcon pile={p} />{m(`pile.${p}`)}</strong>
        </div>
      })}
    </div>
    <p className="mission-legend"><Shape shape="◆" ghost /> {m('legend')}</p>
  </section>
}
/** Finds a block anywhere in the program tree. */
function findBlock(list: Block[], id: string | null | undefined): Block | undefined {
  if (!id) return undefined
  for (const b of list) {
    if (b.id === id) return b
    if ('body' in b) { const inner = findBlock(b.body, id) ?? (b.type === 'if' ? findBlock(b.else ?? [], id) : undefined); if (inner) return inner }
  }
  return undefined
}

/** Name and icon of a complete block. */
function blockName(b: Block): string {
  if (b.type === 'takeBelt') return m('block.takeBelt')
  if (b.type === 'takePile') return m('block.takePile', { pile: m(`pile.${b.pile}`) })
  if (b.type === 'putPile') return m('block.putPile', { pile: m(`pile.${b.pile}`) })
  if (b.type === 'repeat') return m('block.repeat', { count: b.count ?? 2 })
  if (b.type === 'if') return m('block.if', { shape: b.condition.kind === 'atom' && b.condition.atom.kind === 'heldShape' ? b.condition.atom.shape : '' })
  if (b.type === 'while') return m('block.while')
  return b.type
}
function BlockFace({ block }: { block: Block }) {
  const icon = block.type === 'takeBelt' || block.type === 'takePile' ? '✋' : block.type === 'putPile' ? '⬇' : block.type === 'repeat' ? '🔁' : block.type === 'while' ? '⟳' : '?'
  return <span className="mission-face"><span className="mission-icon" aria-hidden="true">{icon}{'pile' in block && <PileIcon pile={block.pile} />}</span><span className="mission-name">{blockName(block)}</span></span>
}

type Lane = { kind: 'main' } | { kind: 'body' | 'else'; id: string }
const laneKey = (lane: Lane) => lane.kind === 'main' ? 'main' : `${lane.kind}:${lane.id}`

export function FactoryMissionPage({ index, onBack, onNext, onCleared }: { index: number; onBack: () => void; onNext?: () => void; onCleared: (id: string) => void }) {
  const mission = missions[index]
  const [playback] = useState(() => new FactoryPlaybackController(new FactoryEditorController({ start: structuredClone(mission.start), program: { main: mission.mode === 'slots' ? fillSlots(mission.solution, []) : [], functions: [] }, orders: [], target: 0, signals: [] }, { stages: {}, unlockAll: true })))
  const editor = playback.editor
  const playing = useController(playback)
  const editing = useController(editor)
  useEffect(() => { playback.activate(); playback.setSpeed('slow'); return playback.dispose }, [playback])
  // Slots mode keeps the chosen block for each empty slot; free mode keeps an insertion lane.
  const total = mission.mode === 'slots' ? leafCount(mission.solution) : 0
  const [fills, setFills] = useState<(Block | null)[]>(() => Array.from({ length: total }, () => null))
  const [selected, setSelected] = useState(0)
  const [lane, setLane] = useState<Lane>({ kind: 'main' })
  const busy = playing.running || editing.locked
  const done = playing.finished && !!playing.frame && !playing.frame.error
  const success = done && reachedGoal(playing.frame!.state, mission.goal)
  useEffect(() => { if (success) onCleared(mission.id) }, [success, mission.id, onCleared])
  const missing = fills.filter(f => !f).length
  const setSlot = (i: number, block: Block | null) => {
    const next = fills.map((f, at) => at === i ? block : f)
    if (!editor.setMain(fillSlots(mission.solution, next)) && JSON.stringify(fillSlots(mission.solution, next)) !== JSON.stringify(editor.doc.main)) return
    setFills(next)
    const empty = next.findIndex(f => !f)
    setSelected(block ? (empty < 0 ? i : empty) : i)
  }
  const pick = (template: Block) => {
    if (busy) return
    if (playing.frame) playback.reset()
    if (mission.mode === 'slots') { setSlot(selected, template); return }
    const id = editor.nextBlockId()
    const target: FactoryTarget = lane.kind === 'main' ? { kind: 'main' } : lane
    if (editor.add({ ...structuredClone(template), id }, target) && 'body' in template) setLane({ kind: ('body' as const), id })
  }
  const removeBlock = (id: string) => {
    if (busy) return
    if (playing.frame) playback.reset()
    editor.remove(id)
    if (lane.kind !== 'main' && lane.id === id) setLane({ kind: 'main' })
  }
  const setCount = (b: Extract<Block, { type: ('repeat') }>, by: number) => {
    if (busy || b.count === undefined) return
    const count = Math.min(10, Math.max(2, b.count + by))
    editor.replace(b.id, { ...b, count })
  }
  const state: State = playing.frame?.state ?? { ...editing.input.start, held: null, A: 0 }
  const active = findBlock(editing.input.program.main, playing.frame?.activeBlockId)
  const place = playing.frame ? stationOf(active) : 0
  // The claw stays where its last move/pick happened; adjusting state while rendering is React's documented pattern for derived memory.
  const [clawAt, setClawAt] = useState<Station>(0)
  if (place !== null && place !== clawAt) setClawAt(place)
  const wrong = done && !success ? piles.filter(p => JSON.stringify(shapes(state.piles[p])) !== JSON.stringify(mission.goal.piles[p])) : []
  // Program views
  const slotTree = (list: Block[], first: number): [ReactNode[], number] => {
    let at = first
    const nodes = list.map((b, i) => {
      if ('body' in b) {
        const [inner, afterBody] = slotTree(b.body, at)
        const [other, afterElse] = b.type === 'if' ? slotTree(b.else ?? [], afterBody) : [[], afterBody]
        at = afterElse
        return <div key={i} className={`mission-frame mission-frame--${b.type}${playing.frame?.activeBlockId === b.id ? ' mission-active' : ''}`}><span className="mission-frame-head"><BlockFace block={b} /></span>
          <div className="mission-lane">{inner}</div>
          {b.type === 'if' && <><span className="mission-frame-head">{m('else')}</span><div className="mission-lane">{other}</div></>}
        </div>
      }
      const here = at++, fill = fills[here]
      return <button key={i} type="button" disabled={busy} className={`mission-slot${fill ? ` mission-tile mission-tile--${fill.type}` : ''}${selected === here && !fill ? ' mission-slot--next' : ''}${playing.frame?.activeBlockId === `slot-${here}` ? ' mission-active' : ''}`} aria-label={fill ? m('slotFilled', { number: here + 1, block: blockName(fill) }) : m('slotEmpty', { number: here + 1 })} onClick={() => fill ? setSlot(here, null) : setSelected(here)}>
        <span className="mission-slot-number" aria-hidden="true">{here + 1}</span>{fill ? <BlockFace block={fill} /> : <span aria-hidden="true">?</span>}
      </button>
    })
    return [nodes, at]
  }
  const addHere = (target: Lane) => <button type="button" disabled={busy} className={`mission-slot mission-add${laneKey(lane) === laneKey(target) ? ' mission-slot--next' : ''}`} aria-pressed={laneKey(lane) === laneKey(target)} aria-label={m(target.kind === 'main' ? 'addMain' : target.kind === 'else' ? 'addElse' : 'addInside')} onClick={() => setLane(target)}>+</button>
  const freeTree = (list: Block[], here: Lane): ReactNode => <>{list.map(b => 'body' in b
    ? <div key={b.id} className={`mission-frame mission-frame--${b.type}${playing.frame?.activeBlockId === b.id ? ' mission-active' : ''}`}>
      <span className="mission-frame-head"><BlockFace block={b} />{b.type === 'repeat' && b.count !== undefined && <span className="mission-stepper"><button type="button" disabled={busy || b.count <= 2} aria-label={m('fewer')} onClick={() => setCount(b, -1)}>−</button><button type="button" disabled={busy || b.count >= 10} aria-label={m('more')} onClick={() => setCount(b, 1)}>+</button></span>}<button type="button" className="mission-remove" disabled={busy} aria-label={m('remove', { block: blockName(b) })} onClick={() => removeBlock(b.id)}>✕</button></span>
      <div className="mission-lane">{freeTree(b.body, { kind: ('body' as const), id: b.id })}</div>
      {b.type === 'if' && <><span className="mission-frame-head">{m('else')}</span><div className="mission-lane">{freeTree(b.else ?? [], { kind: ('else' as const), id: b.id })}</div></>}
    </div>
    : <div key={b.id} className={`mission-tile mission-tile--${b.type}${playing.frame?.activeBlockId === b.id ? ' mission-active' : ''}`}><BlockFace block={b} /><button type="button" className="mission-remove" disabled={busy} aria-label={m('remove', { block: blockName(b) })} onClick={() => removeBlock(b.id)}>✕</button></div>)}{addHere(here)}</>
  const status = success ? m('success') : done ? m(wrong.length ? 'differentAt' : 'different', { piles: wrong.map(p => m(`pile.${p}`)).join(', ') }) : playing.frame?.error ? factoryObservation(playing.frame, playing.previous) : !playing.frame ? (mission.mode === 'slots' ? m(missing ? 'readySlots' : 'readyRun') : m('readyFree')) : factoryObservation(playing.frame, playing.previous)
  return <section className="mission-page factory-page"><ConceptDefs />
    <header className="mission-header"><h1 data-page-title tabIndex={-1}>{t('factory.missionTitle', { number: index + 1, title: t(`factory.missionList.${mission.id}.title`) })}</h1><button className="ui-button ui-button--secondary ui-button--compact" type="button" onClick={onBack}>{t('factory.missionsBack')}</button></header>
    <p className="mission-goal"><span aria-hidden="true">☆ </span>{t(`factory.missionList.${mission.id}.goal`)}</p>
    <div className="mission-layout">
      <div className="mission-side">
        <Scene state={state} goal={mission.goal} at={clawAt} acting={!!playing.frame && place !== null && !done} wrong={wrong} />
        <div className="mission-run">
          <button className="mission-go" type="button" disabled={busy || (mission.mode === 'slots' && missing > 0) || !editing.input.program.main.length} onClick={() => { playback.reset(); playback.play() }}>{m('go')}</button>
          <button className="ui-button ui-button--secondary" type="button" disabled={busy || (mission.mode === 'slots' && missing > 0)} onClick={playback.step}>{m('step')}</button>
          <button className="ui-button ui-button--secondary" type="button" disabled={!playing.frame} onClick={playback.reset}>{m('reset')}</button>
        </div>
        {playing.frame && !done && active && <p className="mission-now" aria-live="polite"><span>{m('nowRunning')}</span><span className={`mission-now-block mission-tile--${active.type}`}><BlockFace block={active} /></span></p>}
        <div role="status" className={`mission-status${success ? ' mission-status--success' : done ? ' mission-status--different' : ''}`}><p>{status}</p>
          {success && (onNext ? <button className="ui-button ui-button--primary" type="button" onClick={onNext}>{t('factory.missionNext')}</button> : <button className="ui-button ui-button--primary" type="button" onClick={onBack}>{t('factory.missionAllDone')}</button>)}
        </div>
      </div>
      <div className="mission-work">
        <h2 className="mission-title">{m('blocks')}</h2>
        <div className="mission-palette">{mission.palette.map((b, i) => <button key={i} type="button" disabled={busy} className={`mission-block mission-tile--${b.type}`} aria-label={m('addBlock', { block: blockName(b) })} onClick={() => pick(b)}><BlockFace block={b} /></button>)}</div>
        <h2 className="mission-title">{m(mission.mode === 'slots' ? 'programSlots' : 'programFree')}</h2>
        <div className="mission-program" aria-label={m('program')}>{mission.mode === 'slots' ? slotTree(mission.solution, 0)[0] : freeTree(editing.input.program.main, { kind: 'main' })}</div>
      </div>
    </div>
  </section>
}
