import type { AppController } from '../../controller/AppController'
import { eulerPuzzles } from '../../model/euler'
import { stageLabel, t } from '../../i18n/I18n'
import { CompletionStamp } from '../components/CompletionStamp'
import './AlgorithmsPage.css'

// ALG1 algorithm puzzles: one-stroke drawing (always open) and wall-following mazes (after unit 6).
type Props = { mazeCards: AppController['mazeCards']; eulerSolved: boolean[]; onEuler: (index: number) => void; onMaze: (index: number) => void; onHome: () => void }
export function AlgorithmsPage({ mazeCards, eulerSolved, onEuler, onMaze, onHome }: Props) {
  return <section className="algorithms-page theme-sketchbook">
    <h1 tabIndex={-1} data-page-title>{t('algorithms.title')}</h1>
    <div className="ui-actions"><button className="ui-button ui-button--secondary" type="button" onClick={onHome}>{t('home')}</button></div>
    <p>{t('algorithms.intro')}</p>
    <section aria-labelledby="algorithms-euler" className="algorithms-group">
      <h2 id="algorithms-euler">{t('euler.title')}</h2>
      <p>{t('euler.intro')}</p>
      <ol className="algorithms-cards">{eulerPuzzles.map((puzzle, index) => <li key={puzzle.id}>
        <button type="button" className="algorithms-card" onClick={() => onEuler(index)} aria-label={`${index + 1}. ${t(`euler.${puzzle.id}.name`)}`}>
          <EulerThumb index={index} />
          <strong>{index + 1}. {t(`euler.${puzzle.id}.name`)}</strong>
          {eulerSolved[index] && <CompletionStamp />}
        </button>
      </li>)}</ol>
    </section>
    <section aria-labelledby="algorithms-maze" className="algorithms-group">
      <h2 id="algorithms-maze">{t('maze.title')}</h2>
      <p>{t('maze.intro')}</p>
      {!mazeCards.some(card => card.unlocked) && <p className="algorithms-lock" role="note">{t('maze.lock')}</p>}
      <ol className="algorithms-cards">{mazeCards.map(({ stage, index, unlocked, completed }) => <li key={stage.id}>
        <button type="button" className={`algorithms-card world-${stage.world}`} disabled={!unlocked} onClick={() => onMaze(index)}>
          <strong>{stageLabel(stage, true)}</strong>
          {completed && <CompletionStamp />}
          <span>{unlocked ? t('unlocked') : t('locked')}</span>
        </button>
      </li>)}</ol>
    </section>
  </section>
}

function EulerThumb({ index }: { index: number }) {
  const puzzle = eulerPuzzles[index]
  return <svg className="euler-thumb" viewBox="-0.5 -0.5 5 5" aria-hidden="true">
    {puzzle.edges.map(([a, b], i) => <line key={i} x1={puzzle.points[a].x} y1={puzzle.points[a].y} x2={puzzle.points[b].x} y2={puzzle.points[b].y} />)}
    {puzzle.points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={0.25} />)}
  </svg>
}
