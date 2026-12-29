import { LearningPage } from './pages/LearningPage'
import { lazy, Suspense, useEffect, useRef, useState, type RefObject } from 'react'
import { allStages as stages, isLastStage } from '../model/stages'
import { AppController } from '../controller/AppController'
import { useController } from './hooks/useController'
import { HomePage } from './pages/HomePage'
import { StageSelectPage } from './pages/StageSelectPage'
import { i18n, resolveLocale, type Locale } from '../i18n/I18n'
const FactoryProjectsPage = lazy(() => import('./pages/FactoryPage').then(module => ({ default: module.FactoryProjectsPage })))
const BoltPage = lazy(() => import('./pages/BoltPage').then(module => ({ default: module.BoltPage })))
const AdminPage = lazy(() => import('./pages/AdminPage').then(module => ({ default: module.AdminPage })))
const PredictionPage = lazy(() => import('./pages/PredictionPage').then(module => ({ default: module.PredictionPage })))
const PlayPage = lazy(() => import('./pages/PlayPage').then(module => ({ default: module.PlayPage })))

// Commit with the resolved page so its heading exists before moving focus.
function PageFocus({ main, focusUnit }: { main: RefObject<HTMLElement | null>; focusUnit?: number }) {
  useEffect(() => {
    const title = main.current?.querySelector<HTMLElement>(focusUnit ? `[data-unit="${focusUnit}"] h2` : '[data-page-title]')
    title?.focus()
    if (focusUnit) title?.scrollIntoView({ block: 'start' })
  }, [main, focusUnit])
  return null
}

function App({ controller: supplied, onLanguageChange }: { controller?: AppController; onLanguageChange?: (locale: Locale) => void } = {}) {
  const [controller] = useState(() => supplied ?? new AppController())
  const [locale, setLocale] = useState(() => resolveLocale(i18n.locale, controller.repository.getLanguage()))
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = i18n.t('title')
  }, [locale])
  const changeLanguage = () => {
    const next = locale === 'ko' ? 'en' : 'ko'
    i18n.locale = next
    controller.repository.saveLanguage(next)
    setLocale(next)
    onLanguageChange?.(next)
  }
  const screen = useController(controller)
  const main = useRef<HTMLElement>(null)
  const pageKey = screen.page === 'play' ? `play-${screen.index}` : screen.page
  const focusUnit = screen.page === 'list' ? screen.unit : undefined
  const progress = controller.progress
  return <main className="app" ref={main}>
    <Suspense key={pageKey} fallback={<p role="status">{i18n.t('loading')}</p>}>
    {screen.page === 'home' && <HomePage onWorld={controller.openWorld} onFactory={controller.factory} onBolt={controller.openBolt} onAdmin={controller.admin} onLearning={controller.learning} onResetDemos={controller.repository.resetDemos} locale={locale} onLanguageChange={changeLanguage} progress={progress} onStart={controller.start} onContinue={controller.openStage} onList={controller.list} persistent={controller.repository.persistent} onClear={controller.clearProgress} />}
    {screen.page === 'factory' && <FactoryProjectsPage repository={controller.repository} onHome={controller.home} />}
    {screen.page === 'bolt' && controller.bolt && <BoltPage controller={controller.bolt} onHome={controller.home} />}
    {screen.page === 'list' && <StageSelectPage onLearning={controller.learning} isReview={controller.isReview} onReview={controller.setReview} progress={progress} onSelect={controller.openStage} onHome={controller.home} onPrediction={controller.openPrediction} />}
    {screen.page === 'admin' && <AdminPage data={controller.adminData} onHome={controller.home} onUnlockAll={controller.setUnlockAll} />}
    {screen.page === 'learning' && <LearningPage data={controller.learningData} onHome={controller.home} onList={controller.list} onUnit={controller.unitList} onSelect={controller.openStage} onRemove={id => controller.setReview(id, false)} />}
    {screen.page === 'prediction' && controller.prediction && <PredictionPage controller={controller.prediction} onBack={controller.list} />}
    {screen.page === 'play' && <PlayPage key={screen.index} stage={stages[screen.index]} progressStore={controller.repository} controller={controller.game} onList={controller.list} lastStage={isLastStage(screen.index)} onNextUnit={controller.nextUnit} onNext={controller.next} />}
    <PageFocus main={main} focusUnit={focusUnit} />
    </Suspense>
  </main>
}
export default App
