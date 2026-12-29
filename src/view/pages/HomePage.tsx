import { LearningButton } from './LearningPage'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { iconRegistry } from '../theme/iconRegistry'
import { worlds } from '../theme/themes'
import { ConceptDefs, WorldScene, Symbol } from '../theme/Symbols'
import type { Progress } from '../../model/ProgressRepository'
import { t, i18n, languageControl, type Locale } from '../../i18n/I18n'
import { continueStageIndex, courseCompleted, stageCards } from '../../controller/flow'
import { stages as unit1Stages } from '../../model/stages'

type Props = { onWorld?: (world: typeof worlds[number]) => void; onFactory?: () => void; onBolt?: () => void; onAdmin?: () => void; onLearning?: () => void; onResetDemos?: () => void; locale?: Locale; onLanguageChange?: () => void; progress: Progress; onStart: () => void; onContinue: (index: number) => void; onList: () => void; persistent?: boolean; onClear?: () => boolean }
export function HomePage({ onWorld, onFactory, onBolt, onAdmin, onLearning, progress, onStart, onContinue, onList, persistent = false, onClear, locale = 'ko', onLanguageChange, onResetDemos }: Props) {
  const [resetDemo, setResetDemo] = useState(false)
  const [credits, setCredits] = useState(false)
  const [info, setInfo] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [clearFailed, setClearFailed] = useState(false)
  const [notice, setNotice] = useState<string>()
  const next = continueStageIndex(progress)
  const cards = stageCards(progress)
  const worldOpen = (world: string) => cards.some(card => card.index < unit1Stages.length && card.stage.world === world && card.unlocked)
  return <section className="home-page"><ConceptDefs />
    <div className="home-tools">
    <button className="privacy-info-button ui-button ui-button--quiet ui-button--compact" type="button" aria-label={t('privacy.title')} onClick={() => { setConfirm(false); setNotice(undefined); setInfo(true) }}><span aria-hidden="true">ⓘ</span></button>
    {onAdmin && <button className="admin-entry ui-button ui-button--quiet ui-button--compact" type="button" onClick={onAdmin}>{t('admin.title')}</button>}
    <button className="language-button ui-button ui-button--quiet ui-button--compact" lang="ko" type="button" aria-label={languageControl.label} onClick={onLanguageChange}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18M5 7h14M5 17h14" /></svg>
      <span lang={locale === 'ko' ? 'en' : 'ko'}>{languageControl.names[locale === 'ko' ? 'en' : 'ko']}</span>
    </button>
    </div>
    {onResetDemos && <button className="ui-button ui-button--quiet ui-button--compact" type="button" onClick={() => setResetDemo(true)}>{t('demo.reset')}</button>}
    {resetDemo && <RecordDialog demoReset confirm onClose={() => setResetDemo(false)} onConfirm={() => {}} onCancel={() => setResetDemo(false)} onClear={() => { onResetDemos?.(); setResetDemo(false) }} />}
    {info && <RecordDialog clearFailed={clearFailed} confirm={confirm} notice={clearFailed ? t('privacy.clearFailed') : notice ?? (!persistent ? t('privacy.unavailable') : undefined)} onClose={() => setInfo(false)} onConfirm={() => setConfirm(true)} onCancel={() => setConfirm(false)} onClear={() => {
      const cleared = onClear?.() ?? false
      setConfirm(false)
      setClearFailed(!cleared)
      setNotice(t(!persistent ? 'privacy.unavailable' : cleared ? 'privacy.cleared' : 'privacy.clearFailed'))
    }} />}
    <h1 tabIndex={-1} data-page-title>{t('title')}</h1>
    <p>{t('introduction')}</p>
    <p>{t('themes.introduction')}</p>
    {courseCompleted(progress) && <div className="home-completion" role="status"><span aria-hidden="true">{worlds.map(world => <Symbol key={world} name={world} />)}</span><strong>{t('synthesis.homeComplete')}</strong></div>}
    <div className="world-gallery">{worlds.map(world => onWorld
      ? <button key={world} type="button" className={`world-preview world-preview--button world-${world}${worldOpen(world) ? '' : ' world-preview--locked'}`} aria-label={t(worldOpen(world) ? 'themes.play' : 'themes.playLocked', { name: t(`themes.${world}.name`) })} onClick={() => onWorld(world)}><WorldScene world={world} /><h2>{!worldOpen(world) && <span className="world-lock" aria-hidden="true">🔒 </span>}{t(`themes.${world}.name`)}</h2><p>{t(`themes.${world}.description`)}</p></button>
      : <article key={world} className={`world-preview world-${world}`}><WorldScene world={world} /><h2>{t(`themes.${world}.name`)}</h2><p>{t(`themes.${world}.description`)}</p></article>)}</div>
    <div className="home-actions">
      <div className="playback-controls ui-actions ui-actions--center">
        {next !== undefined && <button className="ui-button ui-button--primary" type="button" onClick={() => onContinue(next)}>{t('continue')}</button>}
        <button className={`ui-button ui-button--${next === undefined ? 'primary' : 'secondary'}`} type="button" onClick={onStart}>{t('start')}</button>
      </div>
      <div className="ui-actions ui-actions--center home-navigation">
        <LearningButton onClick={onLearning} />
        {onFactory && <button className="factory-entry ui-button ui-button--secondary" type="button" onClick={onFactory}><Symbol name="diamond" /><span>{t('factory.title')}</span></button>}
        {onBolt && <button className="bolt-entry ui-button ui-button--secondary" type="button" onClick={onBolt}><span aria-hidden="true">🔋</span><span>{t('bolt.title')}</span></button>}
        <button className="ui-button ui-button--secondary" type="button" onClick={onList}>{t('stageList')}</button>
      </div>
    </div>
    <button className="credits-button ui-button ui-button--quiet ui-button--compact" type="button" onClick={() => setCredits(true)}>{t('openSourceCredits')}</button>
    {credits && <HomeDialog titleId="credits-title" title={t('openSourceCredits')} onClose={() => setCredits(false)}>
      <ul>{Object.values(iconRegistry).map(({ id, source }) => <li key={id}>
        <strong>{source.package} {source.version}</strong> ({source.license}) · <code>{'url' in source ? <a href={source.url}>{source.name}</a> : source.name}</code>
      </li>)}</ul>
      <div className="ui-actions ui-actions--dialog"><button className="ui-button ui-button--quiet" type="button" onClick={() => setCredits(false)}>{t('close')}</button></div>
    </HomeDialog>}
  </section>
}


function HomeDialog({ titleId, title, onClose, children }: { titleId: string; title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current?.focus()
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  return <div className="modal-backdrop"><div ref={dialog} className="result-modal privacy-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); onClose() }
    if (event.key === 'Tab') {
      const buttons = dialog.current?.querySelectorAll<HTMLElement>('button, a[href]')
      if (!buttons?.length) return
      const first = buttons[0], last = buttons[buttons.length - 1]
      // Credits keep the close action in the forward cycle; Shift+Tab still reaches source links.
      const close = dialog.current?.querySelector<HTMLElement>('.ui-actions--dialog button:last-child')
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        event.preventDefault(); last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); (titleId === 'credits-title' ? close ?? first : first).focus()
      }
    }
  }}>
    <h2 id={titleId}>{title}</h2>
    {children}
  </div></div>
}

type DialogProps = { demoReset?: boolean; clearFailed?: boolean; confirm: boolean; notice?: string; onClose: () => void; onConfirm: () => void; onCancel: () => void; onClear: () => void }
export function RecordDialog({ demoReset, clearFailed, confirm, notice, onClose, onConfirm, onCancel, onClear }: DialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  const erase = useRef<HTMLButtonElement>(null)
  const previousConfirm = useRef(confirm)
  useEffect(() => {
    if (confirm) cancel.current?.focus()
    else if (previousConfirm.current) erase.current?.focus()
    previousConfirm.current = confirm
  }, [confirm])
  return <HomeDialog titleId="privacy-title" title={t(demoReset ? 'demo.reset' : 'privacy.title')} onClose={onClose}>
    {confirm ? <>
      <p>{t(demoReset ? 'demo.confirm' : 'privacy.confirm')}</p>
      <div className="playback-controls ui-actions ui-actions--dialog">
        <button className="ui-button ui-button--danger" type="button" onClick={onClear}>{t(demoReset ? 'demo.reset' : 'privacy.erase')}</button>
        <button className="ui-button ui-button--secondary" ref={cancel} type="button" onClick={onCancel}>{t('privacy.cancel')}</button>
      </div>
    </> : <>
      <p>{t('privacy.location')}</p>
      <p>{t('privacy.records')}</p>
      <p>{t('privacy.browser')}</p>
      <a className="teacher-guide-link" href={`${import.meta.env.BASE_URL}${i18n.locale === 'en' ? 'guide-en.html' : 'guide.html'}`}>{t('privacy.guide')}</a>
      {notice && <p role="status">{notice}</p>}
      <div className="playback-controls ui-actions ui-actions--dialog">
        <button className="ui-button ui-button--danger" ref={erase} type="button" onClick={clearFailed ? onClear : onConfirm}>{t(clearFailed ? 'privacy.tryAgain' : 'privacy.clear')}</button>
        <button className="ui-button ui-button--quiet" type="button" onClick={onClose}>{t('close')}</button>
      </div>
    </>}
  </HomeDialog>
}
