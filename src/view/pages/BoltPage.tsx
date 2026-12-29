import './BoltPage.css'
import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../../i18n/I18n'
import { boltCode, boltDirections, boltLevels, boltLimits, countBolt, scanBolt, type BoltBlock, type BoltDirection } from '../../model/bolt'
import type { BoltController, BoltState } from '../../controller/BoltController'
import { useController } from '../hooks/useController'

const arrows: Record<BoltDirection | 'repeat', string> = { up: '↑', down: '↓', left: '←', right: '→', repeat: '↻' }
const ink = '#1d1a14'

function Robot() {
  return <svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="93" rx="26" ry="5" fill="#0003" /><path d="M50 14V4" stroke={ink} strokeWidth="4" /><circle cx="50" cy="5" r="5" fill="#ffd23f" stroke={ink} strokeWidth="3" /><rect x="58" y="62" width="14" height="22" rx="6" fill="#1f5fb8" stroke={ink} strokeWidth="3" /><rect x="28" y="62" width="14" height="22" rx="6" fill="#1f5fb8" stroke={ink} strokeWidth="3" /><rect x="24" y="48" width="52" height="28" rx="10" fill="#eef4ff" stroke={ink} strokeWidth="3" /><circle cx="50" cy="62" r="6" fill="#ffd23f" stroke={ink} strokeWidth="2.5" /><rect x="16" y="13" width="68" height="40" rx="18" fill="#3b86e8" stroke={ink} strokeWidth="3" /><rect x="26" y="22" width="52" height="20" rx="10" fill="#14243a" /><circle cx="58" cy="32" r="4.5" fill="#7ef0ff" /><circle cx="72" cy="32" r="4.5" fill="#7ef0ff" /><path d="M22 20q6-5 14-5" stroke="#cfe2ff" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
}
const crate = <svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="8" width="92" height="88" rx="8" fill="#7a4a1e" /><rect x="4" y="4" width="92" height="86" rx="8" fill="#b97a3c" /><path d="M14 14l72 66M86 14l-72 66" stroke="#8a5526" strokeWidth="7" /><rect x="4" y="4" width="92" height="86" rx="8" fill="none" stroke="#5c3714" strokeWidth="4" /></svg>
const battery = <svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="90" rx="22" ry="5" fill="#0003" /><rect x="40" y="10" width="20" height="10" rx="3" fill={ink} /><rect x="28" y="18" width="44" height="68" rx="9" fill="#2fbf5b" stroke={ink} strokeWidth="4" /><path d="M54 28L38 56h12l-4 22 16-30H50z" fill="#ffd23f" stroke={ink} strokeWidth="3" strokeLinejoin="round" /></svg>
const base = (open: boolean) => <svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="66" rx="40" ry="20" fill={ink} /><ellipse cx="50" cy="62" rx="40" ry="20" fill={open ? '#ffd23f' : '#9aa3a0'} stroke={ink} strokeWidth="3" /><ellipse cx="50" cy="62" rx="24" ry="11" fill={open ? '#fff3b0' : '#c8cfcc'} /><path d="M50 62V14" stroke={ink} strokeWidth="4" /><path d="M50 14h30l-8 9 8 9H50z" fill={open ? '#12a150' : '#6e7774'} stroke={ink} strokeWidth="3" strokeLinejoin="round" /></svg>

function BoltBoard({ state }: { state: BoltState }) {
  const { map } = boltLevels[state.level]
  const scan = scanBolt(boltLevels[state.level])
  const frame = state.run?.frames[state.frame]
  const pos = frame?.pos ?? scan.start, left = frame?.batteries ?? scan.batteries
  const rows = map.length, cols = map[0].length
  const mood = frame?.event === 'crash' ? ' bolt-robot--crash' : frame?.event === 'goal' ? ' bolt-robot--win' : ''
  return <div className="bolt-board" role="img" aria-label={t('bolt.board', { row: pos.row, column: pos.col, count: left.length })}
    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, aspectRatio: `${cols} / ${rows}`, width: `min(100%, calc(46dvh * ${cols} / ${rows}))` }}>
    {map.flatMap((line, row) => Array.from(line).map((cell, col) => <div key={`${row},${col}`} className={`bolt-cell${(row + col) % 2 ? ' bolt-cell--alt' : ''}`}>
      {cell === '#' ? crate : cell === 'G' ? base(!left.length) : left.includes(`${row},${col}`) ? battery : null}
    </div>))}
    <div key={state.level} className={`bolt-robot${frame?.facingLeft ? ' bolt-robot--left' : ''}${mood}`} style={{ width: `${100 / cols}%`, height: `${100 / rows}%`, left: `${pos.col * 100 / cols}%`, top: `${pos.row * 100 / rows}%` }}><Robot /></div>
  </div>
}

function Program({ controller, state }: { controller: BoltController; state: BoltState }) {
  const now = state.run?.frames[state.frame]
  const marker = <li key="cursor" className="bolt-cursor">
    <span><span aria-hidden="true">▶ </span>{t(state.cursor.parent === undefined ? 'bolt.here' : 'bolt.hereInside')}</span>
    {state.cursor.parent !== undefined && <button type="button" onClick={controller.leaveRepeat}>{t('bolt.leave')}</button>}
  </li>
  const list = (blocks: BoltBlock[], parent?: number): ReactNode[] => {
    const items = blocks.map(block => {
      const selected = state.selected === block.id
      const name = t(`bolt.${block.type}`)
      const head = <div className={`bolt-block bolt-${block.type}${selected ? ' bolt-block--selected' : ''}${now?.blockId === block.id ? ' bolt-block--now' : ''}`}>
        <button type="button" className="bolt-block-name" aria-pressed={selected} disabled={state.playing} onClick={() => controller.select(block.id)}><span className="bolt-arrow" aria-hidden="true">{arrows[block.type]}</span>{name}</button>
        {block.type === 'repeat' && <span className="bolt-count" role="group" aria-label={t('bolt.count', { count: block.count })}>
          <button type="button" aria-label={t('bolt.fewer')} disabled={state.playing || block.count <= boltLimits.minCount} onClick={() => controller.changeCount(block.id, -1)}>−</button>
          <b>{t('bolt.times', { count: block.count })}</b>
          <button type="button" aria-label={t('bolt.more')} disabled={state.playing || block.count >= boltLimits.maxCount} onClick={() => controller.changeCount(block.id, 1)}>+</button>
        </span>}
        {selected && <span className="bolt-tools">
          <button type="button" aria-label={t('bolt.earlier')} onClick={() => controller.move(block.id, -1)}>▲</button>
          <button type="button" aria-label={t('bolt.later')} onClick={() => controller.move(block.id, 1)}>▼</button>
        </span>}
        <button type="button" className="bolt-remove" aria-label={t('bolt.remove', { name })} disabled={state.playing} onClick={() => controller.remove(block.id)}>×</button>
      </div>
      return <li key={block.id} className={block.type === 'repeat' ? `bolt-loop${now?.parents.includes(block.id) ? ' bolt-loop--now' : ''}` : undefined}>
        {head}
        {block.type === 'repeat' && <ol>{list(block.body, block.id)}</ol>}
      </li>
    })
    if (!state.playing && state.cursor.parent === parent) items.splice(state.cursor.index, 0, marker)
    return items
  }
  return <ol className="bolt-program" aria-label={t('bolt.program')}>{list(state.program)}</ol>
}

function message(state: BoltState): string {
  if (state.full) return t('bolt.full', { count: boltLimits.blocks })
  const { run } = state, frame = run?.frames[state.frame]
  if (!run || !frame) return state.program.length ? '' : t('bolt.first')
  if (state.finished && run.result !== 'success') return t(`bolt.result.${run.result}`, { count: frame.batteries.length })
  if (frame.event === 'battery') return frame.batteries.length ? t('bolt.battery', { count: frame.batteries.length }) : t('bolt.allBatteries')
  if (frame.event === 'locked') return t('bolt.locked')
  return state.finished ? t('bolt.success') : ''
}

export function BoltPage({ controller, onHome }: { controller: BoltController; onHome: () => void }) {
  const state = useController(controller)
  const { record, level, program } = state
  const best = boltLevels[level].best, blocks = countBolt(program)
  const now = state.run?.frames[state.frame]
  const nextButton = useRef<HTMLButtonElement>(null)
  const cursorId = `${state.cursor.parent ?? ''}:${state.cursor.index}`
  const programCard = useRef<HTMLDivElement>(null)
  useEffect(() => { if (state.earned) nextButton.current?.focus() }, [state.earned])
  // Keep the insert marker and the running block visible inside the list without scrolling the page.
  useEffect(() => {
    const box = programCard.current?.querySelector<HTMLElement>('.bolt-program')
    const target = box?.querySelector<HTMLElement>(`.${state.run ? 'bolt-block--now' : 'bolt-cursor'}`)
    if (!box || !target) return
    const outer = box.getBoundingClientRect(), inner = target.getBoundingClientRect()
    if (inner.top < outer.top) box.scrollTop += inner.top - outer.top - 8
    else if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom + 8
  }, [cursorId, blocks, state.run, state.frame])
  return <section className="bolt-page">
    <header>
      <button className="bolt-chip" type="button" onClick={onHome}>{t('home')}</button>
      <h1 tabIndex={-1} data-page-title>{t('bolt.title')}</h1>
      <nav className="bolt-levels" aria-label={t('bolt.levels')}>{boltLevels.map((_, index) => {
        const stars = record.stars[index] ?? 0
        return <button key={index} type="button" aria-current={index === level ? 'step' : undefined} aria-label={t('bolt.levelStars', { level: index + 1, count: stars })} onClick={() => controller.open(index)}>{index + 1}{stars > 0 && <i aria-hidden="true">{'★'.repeat(stars)}</i>}</button>
      })}</nav>
    </header>
    <div className="bolt-main">
      <div className="bolt-card">
        <p className="bolt-hint"><b>{t('bolt.level', { level: level + 1 })}</b><span>{t(`bolt.hints.${level + 1}`)}</span></p>
        <div className="bolt-board-wrap"><BoltBoard state={state} /></div>
        <p className="bolt-message" role="status">{message(state)}</p>
        <div className="bolt-run">
          {state.playing
            ? <button className="bolt-big bolt-go" type="button" onClick={controller.pause}>{t('bolt.pause')}</button>
            : <button className="bolt-big bolt-go" type="button" disabled={!blocks} onClick={controller.play}><span aria-hidden="true">▶ </span>{t('bolt.play')}</button>}
          <button className="bolt-big" type="button" disabled={!blocks || state.playing} onClick={controller.step}>{t('bolt.step')}</button>
          <button className="bolt-big" type="button" disabled={!state.run} onClick={controller.reset}>{t('bolt.reset')}</button>
        </div>
        <div className="bolt-speed" role="group" aria-label={t('bolt.speed')}>
          <button className="bolt-chip" type="button" aria-pressed={!record.fast} onClick={() => controller.setFast(false)}>{t('bolt.slow')}</button>
          <button className="bolt-chip" type="button" aria-pressed={record.fast} onClick={() => controller.setFast(true)}>{t('bolt.fast')}</button>
        </div>
      </div>
      <div className="bolt-side">
        <div className="bolt-card">
          <h2>{t('bolt.box')}</h2>
          <div className="bolt-palette">
            {boltDirections.map(direction => <button key={direction} type="button" className={`bolt-${direction}`} disabled={state.playing} onClick={() => controller.add(direction)}><span className="bolt-arrow" aria-hidden="true">{arrows[direction]}</span>{t(`bolt.${direction}`)}</button>)}
            {boltLevels[level].repeat && <button type="button" className="bolt-repeat" disabled={state.playing || !controller.canRepeat} onClick={() => controller.add('repeat')}><span className="bolt-arrow" aria-hidden="true">{arrows.repeat}</span>{t('bolt.repeat')}</button>}
          </div>
        </div>
        <div className="bolt-card" ref={programCard}>
          <h2>{t('bolt.program')} <small>{t('bolt.goal', { count: blocks, best })}</small></h2>
          <Program controller={controller} state={state} />
          <div className="bolt-edit">
            <button className="bolt-chip" type="button" disabled={state.playing || !state.canUndo} onClick={controller.undo}>{t('bolt.undo')}</button>
            <button className="bolt-chip" type="button" disabled={state.playing || !blocks} onClick={controller.clear}>{t('bolt.clear')}</button>
          </div>
        </div>
        <div className="bolt-card">
          <div className="bolt-code-head"><h2>{t('bolt.code')}</h2>
            <button className="bolt-chip" type="button" aria-expanded={record.code} onClick={controller.toggleCode}>{t(record.code ? 'bolt.hideCode' : 'bolt.showCode')}</button>
          </div>
          {record.code && <>
            <div className="bolt-speed" role="group" aria-label={t('bolt.language')}>
              <button className="bolt-chip" type="button" aria-pressed={record.lang === 'py'} onClick={() => controller.setLanguage('py')}>Python</button>
              <button className="bolt-chip" type="button" aria-pressed={record.lang === 'js'} onClick={() => controller.setLanguage('js')}>JavaScript</button>
            </div>
            {blocks > 0 ? <ol className="bolt-code" translate="no">{boltCode(program, record.lang).map((line, index) => <li key={index} className={line.id === now?.blockId ? 'bolt-code--now' : now?.parents.includes(line.id) ? 'bolt-code--in' : undefined}>{line.tokens.map((token, i) => token.kind ? <span key={i} className={`bolt-code-${token.kind}`}>{token.text}</span> : token.text)}</li>)}</ol>
              : <p>{t('bolt.noCode')}</p>}
          </>}
        </div>
      </div>
    </div>
    {state.earned && <div className="bolt-modal" role="dialog" aria-modal="true" aria-labelledby="bolt-result" onKeyDown={event => {
      if (event.key === 'Escape') controller.closeResult()
      if (event.key !== 'Tab') return
      const buttons = event.currentTarget.querySelectorAll('button')
      const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1]
      if (document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus() }
    }}><div className="bolt-card">
      <p className="bolt-stars" aria-label={t('stars', { count: state.earned })} role="img">{'★'.repeat(state.earned)}<span>{'★'.repeat(3 - state.earned)}</span></p>
      <h2 id="bolt-result">{t(state.earned === 3 ? 'bolt.perfect' : 'bolt.success')}</h2>
      <p>{t(state.earned === 3 ? 'bolt.used' : 'bolt.better', { count: blocks, best })}</p>
      <div className="bolt-run">
        <button ref={nextButton} className="bolt-big bolt-go" type="button" onClick={controller.next}>{t(level + 1 < boltLevels.length ? 'bolt.next' : 'bolt.again')}</button>
        <button className="bolt-big" type="button" onClick={controller.closeResult}>{t('close')}</button>
      </div>
    </div></div>}
  </section>
}
