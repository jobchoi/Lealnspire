import { CompletionStamp } from '../components/CompletionStamp'
import { earnedChallenges } from '../../model/challenges'
import { LearningButton } from './LearningPage'
import { stages } from '../../model/stages'
import { CourseCompletion } from '../components/CourseCompletion'
import { predictions } from '../../model/predictions'
import { worlds } from '../theme/themes'
import { Symbol } from '../theme/Symbols'
import { stageCards, courseCompleted } from '../../controller/flow'
import { type Progress } from '../../model/ProgressRepository'
import { stageLabel, t } from '../../i18n/I18n'

type Props = { onLearning?: () => void; isReview?: (id: string) => boolean; onReview?: (id: string, selected: boolean) => void; progress: Progress; onSelect: (index: number) => void; onHome: () => void; onPrediction?: (id: string) => void }
export function StageSelectPage({ onLearning, isReview, onReview, progress, onSelect, onHome, onPrediction }: Props) {
  return <section className="stage-select-page">
    <h1 tabIndex={-1} data-page-title>{t('stageList')}</h1>
    <div className="ui-actions"><button className="ui-button ui-button--secondary" type="button" onClick={onHome}>{t('home')}</button>
    <LearningButton onClick={onLearning} /></div>
    {courseCompleted(progress) && <CourseCompletion />}
    {[...worlds, 'bonus' as const, 'unit2' as const, 'unit3' as const, 'unit4' as const, 'unit5' as const, 'unit6' as const, 'unit7' as const, 'unit8' as const, 'unit9' as const, 'unit10' as const, 'unit11' as const, 'unit12' as const].map(world => <div key={world} data-unit={world.startsWith('unit') ? Number(world.slice(4)) : world === 'sketchbook' ? 1 : undefined} className={`stage-world world-${world}`}><h2 tabIndex={-1} className={`world-heading world-${world}`}>{world !== 'unit12' && world !== 'unit11' && world !== 'unit10' && world !== 'unit9' && world !== 'unit8' && world !== 'unit7' && world !== 'bonus' && world !== 'unit2' && world !== 'unit3' && world !== 'unit4' && world !== 'unit6' && world !== 'unit5' && <Symbol name={world} />}{world === 'unit12' ? t('unit12') : world === 'unit11' ? t('unit11') : world === 'unit10' ? t('unit10') : world === 'unit9' ? t('unit9') : world === 'unit8' ? t('unit8') : world === 'unit7' ? t('unit7') : world === 'unit6' ? t('unit6') : world === 'unit5' ? t('unit5') : world === 'unit4' ? t('unit4') : world === 'unit3' ? t('unit3') : world === 'unit2' ? t('unit2') : world === 'bonus' ? t('bonus') : t(`themes.${world}.name`)}</h2><ol className="stage-list">{stageCards(progress).filter(card => world === 'unit12' ? card.stage.id.startsWith('u12-') : world === 'unit11' ? card.stage.id.startsWith('u11-') : world === 'unit10' ? card.stage.id.startsWith('u10-') : world === 'unit9' ? card.stage.id.startsWith('u9-') : world === 'unit8' ? card.stage.id.startsWith('u8-') : world === 'unit7' ? card.stage.id.startsWith('u7-') : world === 'unit6' ? card.stage.id.startsWith('u6-') : world === 'unit5' ? card.stage.id.startsWith('u5-') : world === 'unit4' ? card.stage.id.startsWith('u4-') : world === 'unit3' ? card.stage.id.startsWith('u3-') : world === 'unit2' ? card.stage.id.startsWith('u2-') : world === 'bonus' ? card.index >= stages.length && !card.stage.variants : card.index < stages.length && card.stage.world === world).map(({ stage, index, unlocked }) => {
      return <li key={stage.id}>
        <button type="button" className="stage-card" disabled={!unlocked} onClick={() => onSelect(index)}>
          <strong>{stageLabel(stage, true)}</strong>
          {progress.stages[stage.id]?.completed && <CompletionStamp />}
          {earnedChallenges(stage.id, progress.stages[stage.id]?.challenges).map(c => <span className="challenge-sticker" key={c.id} aria-label={t('challenges.achieved')}>✓</span>)}
          <span>{unlocked ? t('unlocked') : t('locked')}</span>
        </button>
        {unlocked && onReview && <button type="button" className="review-toggle ui-button ui-button--secondary ui-button--compact" aria-pressed={isReview?.(stage.id) ?? false} aria-label={`${t('learning.review')}: ${stageLabel(stage, true)}`} onClick={() => onReview(stage.id, !(isReview?.(stage.id) ?? false))}>{t('learning.review')}</button>}
        {progress.stages[stage.id]?.completed && predictions.filter(p => p.stageId === stage.id).map(p => <button className="prediction-entry ui-button ui-button--secondary ui-button--compact" key={p.id} type="button" aria-label={t('prediction.title')} onClick={() => onPrediction?.(p.id)}><Symbol name="prediction" /> {t('prediction.title')}</button>)}
      </li>
    })}</ol></div>)}
  </section>
}
