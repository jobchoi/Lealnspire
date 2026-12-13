import { useRef } from 'react'
import type { EulerController } from '../../controller/EulerController'
import { eulerPuzzles } from '../../model/euler'
import { useController } from '../hooks/useController'
import { t } from '../../i18n/I18n'
import './AlgorithmsPage.css'

// ALG1 one-stroke drawing: tap dots (or slide a finger) to draw each line once.
type Props = { controller: EulerController; onBack: () => void }
export function EulerPage({ controller, onBack }: Props) {
  const snap = useController(controller)
  const puzzle = eulerPuzzles[snap.index]
  const dragging = useRef(false)
  const last = snap.state.path.at(-1)
  const remaining = snap.state.used.filter(used => !used).length
  const finished = snap.notice === 'done' || snap.notice === 'impossibleRight'
  const pointAt = (x: number, y: number) => {
    const target = document.elementFromPoint(x, y)?.closest<SVGElement>('[data-point]')
    return target ? Number(target.dataset.point) : undefined
  }
  const label = (i: number) => t('euler.point', { number: i + 1 })
    + (snap.showDegrees ? ` ${t('euler.degree', { count: snap.degrees[i] })}` : '')
    + (i === last ? ` ${t('euler.here')}` : snap.next.includes(i) ? ` ${t('euler.canGo')}` : '')
  return <section className="euler-page theme-sketchbook">
    <h1 tabIndex={-1} data-page-title>{t('euler.title')} {snap.index + 1}/{eulerPuzzles.length}: {t(`euler.${puzzle.id}.name`)}</h1>
    <div className="ui-actions"><button className="ui-button ui-button--secondary" type="button" onClick={onBack}>{t('algorithms.title')}</button></div>
    <p className="euler-goal">{t(`euler.${puzzle.id}.goal`)}</p>
    <div className="euler-board">
      <svg viewBox="-0.6 -0.6 5.2 5.2" role="group" aria-label={t('euler.board', { count: remaining })}
        onPointerDown={event => { const p = pointAt(event.clientX, event.clientY); if (p === undefined) return; dragging.current = true; event.currentTarget.setPointerCapture?.(event.pointerId); controller.tap(p) }}
        onPointerMove={event => {
          if (!dragging.current) return
          const p = pointAt(event.clientX, event.clientY)
          const now = controller.getSnapshot()
          if (p !== undefined && p !== now.state.path.at(-1) && now.next.includes(p)) controller.tap(p)
        }}
        onPointerUp={() => { dragging.current = false }} onPointerCancel={() => { dragging.current = false }}>
        {puzzle.edges.map(([a, b], i) => <line key={i} className={snap.state.used[i] ? 'euler-edge euler-edge--drawn' : 'euler-edge'}
          x1={puzzle.points[a].x} y1={puzzle.points[a].y} x2={puzzle.points[b].x} y2={puzzle.points[b].y} />)}
        {puzzle.points.map((p, i) => <g key={i} data-point={i} role="button" tabIndex={0} aria-label={label(i)}
          className={`euler-point${i === last ? ' euler-point--here' : ''}${snap.next.includes(i) ? ' euler-point--next' : ''}${snap.state.path[0] === i ? ' euler-point--start' : ''}`}
          onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); controller.tap(i) } }}>
          <circle className="euler-hit" cx={p.x} cy={p.y} r={0.42} />
          <circle className="euler-dot" cx={p.x} cy={p.y} r={0.2} />
          {snap.showDegrees && <text className={snap.degrees[i] % 2 ? 'euler-degree euler-degree--odd' : 'euler-degree'} x={p.x + 0.3} y={p.y - 0.3} aria-hidden="true">{snap.degrees[i]}</text>}
        </g>)}
      </svg>
    </div>
    <p className="euler-status" role="status">{
      snap.notice === 'done' ? t('euler.done')
      : snap.notice === 'impossibleRight' ? t('euler.impossibleRight')
      : snap.notice === 'impossibleWrong' ? t('euler.impossibleWrong')
      : snap.notice === 'stuck' ? `${t('euler.stuck', { count: remaining })}${snap.tries >= 2 ? ` ${t('euler.stuckHint')}` : ''}`
      : snap.notice === 'notNext' ? t('euler.notNext')
      : snap.status === 'empty' ? t('euler.pickStart') : t('euler.remaining', { count: remaining })
    }</p>
    {finished && <p className="euler-learned">{t(`euler.${puzzle.id}.learned`)}</p>}
    <div className="ui-actions euler-controls">
      {finished && controller.hasNext && <button className="ui-button ui-button--primary" type="button" onClick={controller.next}>{t('euler.next')}</button>}
      {finished && !controller.hasNext && <button className="ui-button ui-button--primary" type="button" onClick={onBack}>{t('algorithms.title')}</button>}
      {!finished && <button className="ui-button ui-button--secondary" type="button" disabled={!snap.state.path.length} onClick={controller.undo}>{t('undo')}</button>}
      <button className={`ui-button ui-button--${snap.notice === 'stuck' ? 'primary' : 'secondary'}`} type="button" disabled={!snap.state.path.length} onClick={controller.retry}>{t('euler.retry')}</button>
      <button className="ui-button ui-button--secondary" type="button" aria-pressed={snap.showDegrees} onClick={controller.toggleDegrees}>{t('euler.showDegrees')}</button>
      {!finished && <button className="ui-button ui-button--secondary" type="button" onClick={controller.impossible}>{t('euler.impossible')}</button>}
    </div>
  </section>
}
