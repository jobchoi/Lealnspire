import { validInput as validFactoryInput } from './factory/program'
import type { RunInput as FactoryInput } from './factory/types'
import { stageChallenges, evaluateChallenge } from './challenges'
import type { ChallengeState } from './challenges'
import { emptyHistory, validHistoryEvent, validDate } from './history'
import type { HistoryDocument, HistoryEvent, HistoryEventInput } from './history'
import { compactHistory, historyLimits, parseHistory } from './historySummary'
import { programDocument } from './types'
import type { Program, ProgramDocument, ProgramInput, FunctionDef, Stage } from './types'
import { normalizeLogicProgram, validDocument } from './program'
import { playableStages as stages, stages as unit1Stages, logicStageId, stageUnit, mazeStageId } from './stages'

export type StageProgress = { completed: boolean; bestStars: number; legacyEvaluationVersion?: 1; completionEvaluationVersion?: 2; challenges?: Record<string, ChallengeState>; lastProgram: Program; functions?: FunctionDef[] }
// unlockAll은 저장되는 진행 기록이 아니라 설정(테스트용 전체 개방)을 읽을 때 붙는 값이다.
export type Progress = { version: 1; stages: Record<string, StageProgress>; unlockAll?: true }
export type ProgressStorage = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void }
export const progressKey = 'lealnspire.progress'
export const progressV2Key = 'lealnspire.progress.v2'
export const progressV3Key = 'lealnspire.progress.v3'
export const progressV4Key = 'lealnspire.progress.v4'
export const legacyHistoryKey = 'lealnspire.history.v1'
export const historyV2Key = 'lealnspire.history.v2'
export const historyKey = 'lealnspire.history.v3'
export type ProgressV3 = Omit<ProgressV2, 'version'> & { version: 3; learnerId: string; historyStartedAt: string; pastDetailsUnavailable: boolean }
export type ProgressV4 = Omit<ProgressV3, 'version'> & { version: 4 }
export type HistoryOptions = { now?: () => string; createId?: () => string }
let identitySequence = 0
const newIdentity = () => `local-${Date.now().toString(36)}-${(++identitySequence).toString(36)}-${Math.random().toString(36).slice(2)}`
export type ProgressV2 = { version: 2; stages: Record<string, Omit<StageProgress, 'lastProgram'> & { lastProgram: ProgramDocument }> }
export const demoIds = ['add-run', 'rotation', 'repeat', 'condition', 'else', 'while', 'function', 'variable', 'logic', 'parameter', 'return', 'event', 'list', 'search']
export const settingsKey = 'lealnspire.settings'
const empty = (): Progress => ({ version: 1, stages: {} })
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const projectsKey = 'lealnspire.projects.v1'
export const projectLimits = { projects: 20, snapshots: 5, bytes: 512 * 1024 }
export type FactorySnapshot = { id: string; sequence: number; documentVersion: 1; rulesVersion: 1; savedAt: string; input: FactoryInput }
export type FactoryProject = { id: string; name: string; world: 'factory'; createdAt: string; savedAt: string; nextSequence: number; snapshots: FactorySnapshot[] }
export type ProjectsDocument = { version: 1; projects: FactoryProject[] }
export type ProjectSaveResult = { status: 'saved' | 'unchanged' | 'unavailable'; project: FactoryProject } | { status: 'snapshotLimit' | 'projectLimit' | 'budget' | 'invalid' }
export function factoryProjectName(name: string, trim = true): string {
  const clean = Array.from(name).filter(char => {
    const code = char.codePointAt(0)!
    return code >= 32 && !(code >= 127 && code <= 159) && !(code >= 0x202a && code <= 0x202e) && !(code >= 0x2066 && code <= 0x2069)
  }).join('')
  return Array.from(trim ? clean.trim() : clean).slice(0, 20).join('')
}
function parseProjects(value: unknown): ProjectsDocument {
  const projects: FactoryProject[] = []
  if (!record(value) || value.version !== 1 || !Array.isArray(value.projects)) return { version: 1, projects }
  const ids = new Set<string>()
  for (const p of value.projects) {
    try {
      if (!record(p) || typeof p.id !== 'string' || !p.id || ids.has(p.id) || p.world !== 'factory' || typeof p.name !== 'string' || !p.name || factoryProjectName(p.name) !== p.name || !validDate(p.createdAt) || !validDate(p.savedAt) || !Number.isSafeInteger(p.nextSequence) || !Array.isArray(p.snapshots) || !p.snapshots.length || p.snapshots.length > 5) continue
      const snapshotIds = new Set<string>(), sequences = new Set<number>()
      if (!p.snapshots.every(v => {
        if (!record(v) || typeof v.id !== 'string' || !v.id || snapshotIds.has(v.id) || !Number.isSafeInteger(v.sequence) || Number(v.sequence) < 1 || sequences.has(Number(v.sequence)) || v.documentVersion !== 1 || v.rulesVersion !== 1 || !validDate(v.savedAt) || !validFactoryInput(v.input)) return false
        snapshotIds.add(v.id); sequences.add(Number(v.sequence)); return true
      }) || Number(p.nextSequence) <= Math.max(...sequences)) continue
      // Copy only the supported schema: runtime frames and arbitrary fields never enter saves.
      projects.push({ id: p.id, name: p.name, world: 'factory', createdAt: p.createdAt, savedAt: p.savedAt, nextSequence: Number(p.nextSequence), snapshots: p.snapshots.map(v => ({ id: v.id, sequence: v.sequence, documentVersion: 1, rulesVersion: 1, savedAt: v.savedAt, input: clone(v.input) })) })
      ids.add(p.id)
    } catch { /* Isolate malformed/deeply nested projects from other works. */ }
  }
  return { version: 1, projects }
}

// Omitted palettes still have the unit's default commands.
function stagePolicy(id: string) {
  const stage = stages.find(stage => stage.id === id)
  const palette: NonNullable<Stage['palette']> = stage?.palette ??
    ['forward', 'turnLeft', 'turnRight', 'repeat', ...(id.startsWith('u2-') ? ['if' as const] : [])]
  return { palette, allowVariableCount: !!stage?.lists || id.startsWith('u5-') || stage?.params === true }
}
export function validStageDocument(value: unknown, id: string): value is ProgramDocument {
  const { palette, allowVariableCount } = stagePolicy(id)
  return validDocument(value, palette, allowVariableCount, logicStageId(id), stages.find(stage => stage.id === id)?.params === true, stages.find(stage => stage.id === id)?.returns === true, stages.find(stage => stage.id === id)?.events === true, !!stages.find(stage => stage.id === id)?.lists, !!stages.find(stage => stage.id === id)?.search)
}

const knownStageIds = new Set(stages.map(stage => stage.id))
function normalizeChallenges(value: unknown): Record<string, ChallengeState> {
  if (!record(value)) return {}
  return Object.fromEntries(Object.entries(value).flatMap(([id, state]) => {
    if (!/^[\w.:-]{1,128}$/.test(id) || !record(state) || !Number.isSafeInteger(state.ruleVersion) || (state.ruleVersion as number) < 1
      || !(state.achievedAt === null || validDate(state.achievedAt))
      || state.partial !== undefined && (!Array.isArray(state.partial) || !state.partial.every(p => ['turnLeft', 'turnRight', 'front', 'back'].includes(p)))) return []
    return [[id, { ruleVersion: state.ruleVersion as number, achievedAt: state.achievedAt as string | null,
      ...(Array.isArray(state.partial) ? { partial: [...new Set(state.partial as string[])] } : {}) }]]
  }))
}
function normalizeStages(entries: Record<string, unknown>, withFunctions = false): Record<string, StageProgress> {
  return Object.fromEntries(Object.entries(entries).flatMap(([id, value]) => {
    if (!knownStageIds.has(id)) return []
    const entry = record(value) ? value : {}
    return [[id, {
      ...(entry.legacyEvaluationVersion === 1 ? { legacyEvaluationVersion: 1 as const } : {}),
      ...(entry.completionEvaluationVersion === 2 ? { completionEvaluationVersion: 2 as const } : {}),
      ...(record(entry.challenges) ? { challenges: normalizeChallenges(entry.challenges) } : {}),
      completed: typeof entry.completed === 'boolean' ? entry.completed : false,
      bestStars: Number.isInteger(entry.bestStars) && (entry.bestStars as number) >= 0 && (entry.bestStars as number) <= 3
        ? entry.bestStars as number : 0,
      ...(withFunctions && Array.isArray(entry.functions) && entry.functions.length ? { functions: entry.functions as FunctionDef[] } : {}),
      lastProgram: validStageDocument({ main: entry.lastProgram, functions: withFunctions ? entry.functions ?? [] : [] }, id) ? (logicStageId(id) ? normalizeLogicProgram(entry.lastProgram as Program) : entry.lastProgram as Program) : [],
    }]]
  }))
}

export function parseProgress(raw: string | null): Progress {
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    if (!record(value) || value.version !== 1 || !record(value.stages)) return empty()
    return { version: 1, stages: normalizeStages(value.stages) }
  } catch {
    return empty()
  }
}

// Each migration is pure; later schema versions can add the next conversion here.
export function migrateV1toV2(raw: string | null): ProgressV2 {
  return toDocument(parseProgress(raw))
}
const migrations = [migrateV1toV2]

function toDocument(progress: Progress): ProgressV2 {
  return { version: 2, stages: Object.fromEntries(Object.entries(progress.stages).map(([id, entry]) =>
    [id, { completed: entry.completed, bestStars: entry.bestStars, ...(entry.legacyEvaluationVersion === 1 ? { legacyEvaluationVersion: 1 as const } : {}), ...(entry.completionEvaluationVersion === 2 ? { completionEvaluationVersion: 2 as const } : {}), ...(entry.challenges ? { challenges: clone(entry.challenges) } : {}), lastProgram: { main: clone(entry.lastProgram), functions: clone(entry.functions ?? []) } }])) }
}
function readJSON(raw: string | null): unknown {
  try { return JSON.parse(raw ?? 'null') } catch { return null }
}
function fromDocument(value: unknown): Progress | undefined {
  if (!record(value) || value.version !== 2 || !record(value.stages)) return undefined
  const entries = Object.fromEntries(Object.entries(value.stages).map(([id, value]) => {
    const entry = record(value) ? value : {}
    const code = entry.lastProgram
    const valid = validStageDocument(code, id)
    return [id, { ...entry, lastProgram: valid ? code.main : [], functions: valid ? code.functions : [] }]
  }))
  return { version: 1, stages: normalizeStages(entries, true) }
}
function unknownVersion(value: unknown): boolean {
  return record(value) && 'version' in value && value.version !== 1 && value.version !== 2
}

// stageIndex는 0부터 시작하며, 순서는 스테이지 데이터 배열을 따른다.
export function isUnlocked(progress: Progress, stageIndex: number): boolean {
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex >= stages.length) return false
  if (progress.unlockAll) return true
  // ALG1: 미로는 6단원(옆 센서·not)을 마친 뒤 차례로 열린다.
  if (mazeStageId(stages[stageIndex].id)) return progress.stages['u6-4']?.completed === true
    && (!mazeStageId(stages[stageIndex - 1].id) || progress.stages[stages[stageIndex - 1].id]?.completed === true)
  if (stages[stageIndex].variants) return unit1Stages.every(stage => progress.stages[stage.id]?.completed === true)
    && (stages[stageIndex - 1]?.variants ? progress.stages[stages[stageIndex - 1].id]?.completed === true : true)
  return stageIndex === 0 || progress.stages[stages[stageIndex - 1].id]?.completed === true
}

function makeStore(storage?: ProgressStorage, options: HistoryOptions = {}) {
  const now = options.now ?? (() => new Date().toISOString())
  const createId = options.createId ?? newIdentity
  let learnerId = createId()
  let historyStartedAt = now()
  let pastDetailsUnavailable = false
  let history: HistoryDocument = emptyHistory()
  let projects: ProjectsDocument = { version: 1, projects: [] }
  let projectsBytes = 0
  let projectsWritable = true
  try {
    const raw = storage?.getItem(projectsKey) ?? null
    projectsBytes = (raw?.length ?? 0) * 2
    const value = readJSON(raw)
    projectsWritable = !(record(value) && 'version' in value && value.version !== 1)
    projects = parseProjects(value)
  } catch { projectsWritable = false }
  let progressWritable = true
  let historyWritable = true
  let preservedBytes = 0
  let settingsBytes = 0
  let futureProgressBytes = 0
  let progressBytes = 0
  let historyBytes = 0
  let historyDirty = false
  let identityPersisted = false
  const deletionStorage = storage
  let seenDemos: string[] = []
  let language: 'ko' | 'en' | undefined
  let unlockAll = false
  let clearedMissions: string[] = []
  try {
    const settings: unknown = JSON.parse(storage?.getItem(settingsKey) ?? 'null')
    if (record(settings) && (settings.version === 1 || settings.version === 2) && (settings.lang === 'ko' || settings.lang === 'en')) language = settings.lang
    if (record(settings) && settings.version === 2 && Array.isArray(settings.seenDemos) && settings.seenDemos.every(id => demoIds.includes(id))) seenDemos = [...new Set(settings.seenDemos)]
    if (record(settings) && settings.version === 2 && settings.unlockAll === true) unlockAll = true
    if (record(settings) && settings.version === 2 && Array.isArray(settings.factoryMissions)) clearedMissions = [...new Set(settings.factoryMissions.filter((id): id is string => typeof id === 'string' && /^m\d{1,2}$/.test(id)))]
    if (record(settings) && (settings.version === 1 || settings.version === 2) && ('lang' in settings || 'seenDemos' in settings)) persistSettings()
  } catch { /* Invalid or unavailable settings use the default language. */ }
  function persistSettings() {
    try {
      const raw = JSON.stringify({ version: 2, ...(language ? { lang: language } : {}), seenDemos, ...(unlockAll ? { unlockAll: true } : {}), ...(clearedMissions.length ? { factoryMissions: clearedMissions } : {}) })
      settingsBytes = raw.length * 2
      storage?.setItem(settingsKey, raw)
    }
    catch { /* Settings remain available for this session. */ }
  }
  let progress = empty()
  try {
    const v4raw = storage?.getItem(progressV4Key) ?? null
    const v3raw = storage?.getItem(progressV3Key) ?? null
    const v4 = readJSON(v4raw)
    // Preserve unknown versions, but recover malformed v4 from the newest legacy data.
    const useV4 = record(v4) && ('version' in v4 && v4.version !== 4 || v4.version === 4 && record(v4.stages))
    const v3 = useV4 ? v4 : readJSON(v3raw)
    const v2raw = storage?.getItem(progressV2Key) ?? null
    const v1raw = storage?.getItem(progressKey) ?? null
    preservedBytes = ((v1raw?.length ?? 0) + (v2raw?.length ?? 0) + (v3raw?.length ?? 0)) * 2
    settingsBytes = (storage?.getItem(settingsKey)?.length ?? 0) * 2
    try {
      const oldHistoryRaw = storage?.getItem(legacyHistoryKey) ?? null
      preservedBytes += (oldHistoryRaw?.length ?? 0) * 2
      const v2HistoryRaw = storage?.getItem(historyV2Key) ?? null
      preservedBytes += (v2HistoryRaw?.length ?? 0) * 2
      const currentHistoryRaw = storage?.getItem(historyKey) ?? null
      const historyRaw = currentHistoryRaw ?? v2HistoryRaw ?? oldHistoryRaw
      const historyValue = readJSON(historyRaw)
      historyWritable = !(record(historyValue) && 'version' in historyValue && historyValue.version !== 1 && historyValue.version !== 2 && historyValue.version !== 3)
      if (historyWritable) {
        history = parseHistory(historyRaw)
        historyDirty = currentHistoryRaw === null && historyRaw !== null
      }
      else { history.incomplete = true; preservedBytes += (currentHistoryRaw?.length ?? 0) * 2 }
    } catch { historyWritable = false; history.incomplete = true }
    if (record(v3) && (useV4 ? v3.version === 4 : v3.version === 3) && record(v3.stages)) {
      identityPersisted = useV4
      progress = fromDocument({ ...v3, version: 2 })!
      if (typeof v3.learnerId === 'string' && /^[\w.:-]{1,128}$/.test(v3.learnerId)) learnerId = v3.learnerId
      else history.incomplete = true
      if (validDate(v3.historyStartedAt)) historyStartedAt = v3.historyStartedAt
      else history.incomplete = true
      pastDetailsUnavailable = v3.pastDetailsUnavailable !== false
      if (!useV4) { persist(); historyDirty = true; flushHistory() }
    } else if (record(v3) && 'version' in v3 && v3.version !== (useV4 ? 4 : 3)) { progressWritable = false; futureProgressBytes = ((useV4 ? v4raw : v3raw)?.length ?? 0) * 2 }
    else {
      const current = readJSON(v2raw)
      const restored = fromDocument(current)
      if (restored) { progress = restored; pastDetailsUnavailable = true }
      else if (!unknownVersion(current) && !unknownVersion(readJSON(v1raw))) {
        progress = fromDocument(migrations[0](v1raw))!
        pastDetailsUnavailable = v1raw !== null
      } else progressWritable = false
      if (progressWritable && (v1raw !== null || v2raw !== null)) { persist(); historyDirty = true; flushHistory() }
    }
  } catch { storage = undefined }
  function progressDocument(): ProgressV4 {
    const saved = toDocument(progress)
    for (const entry of Object.values(saved.stages)) { entry.legacyEvaluationVersion = 1; entry.challenges ??= {} }
    return { ...saved, version: 4, learnerId, historyStartedAt, pastDetailsUnavailable }
  }
  function persist() {
    const raw = JSON.stringify(progressDocument())
    progressBytes = progressWritable ? raw.length * 2 : futureProgressBytes
    if (!storage || !progressWritable) return
    try {
      if (preservedBytes + settingsBytes + projectsBytes + progressBytes + historyBytes > historyLimits.bytes) {
        historyDirty = true
        flushHistory(false)
        if (preservedBytes + settingsBytes + projectsBytes + progressBytes + historyBytes > historyLimits.bytes) throw Error('app storage budget')
      }
      storage?.setItem(progressV4Key, raw)
      identityPersisted = true
    } catch {
      history = compactHistory(history, now(), preservedBytes + settingsBytes + projectsBytes + progressBytes, true)
      try {
        const rawHistory = JSON.stringify(history); historyBytes = rawHistory.length * 2
        if (historyBytes + preservedBytes + settingsBytes + projectsBytes + progressBytes > historyLimits.bytes) throw Error('app storage budget')
        if (historyWritable) storage?.setItem(historyKey, rawHistory)
        storage?.setItem(progressV4Key, raw)
        identityPersisted = true
      } catch { storage = undefined }
    }
  }
  function flushHistory(ensureIdentity = true) {
    if (!historyDirty) return
    if (ensureIdentity && !identityPersisted && progressWritable) persist()
    const otherBytes = preservedBytes + settingsBytes + projectsBytes + (progressBytes || (progressWritable ? JSON.stringify(progressDocument()).length * 2 : futureProgressBytes))
    history = compactHistory(history, now(), otherBytes)
    const write = () => {
      const raw = JSON.stringify(history)
      historyBytes = raw.length * 2
      if (historyBytes + otherBytes > historyLimits.bytes) throw Error('app storage budget')
      if (historyWritable) storage?.setItem(historyKey, raw)
    }
    try { write() }
    catch {
      history = compactHistory(history, now(), otherBytes, true)
      try { write() } catch { history.incomplete = true; historyWritable = false }
    }
    historyDirty = false
  }
  // Apply retention on restore, even when the next action is a read-only dashboard.
  const restoredHistory = compactHistory(history, now(), preservedBytes + settingsBytes + projectsBytes + (progressWritable ? JSON.stringify(progressDocument()).length * 2 : futureProgressBytes))
  if (JSON.stringify(restoredHistory) !== JSON.stringify(history)) { history = restoredHistory; historyDirty = true; flushHistory() }
  flushHistory()
  historyBytes = JSON.stringify(history).length * 2
  let recovered = false
  function recoverHistory() {
    if (recovered) return
    recovered = true
    // A previous process may have disappeared without delivering pagehide.
    const open = new Map<string, HistoryEvent>()
    for (const event of history.events) {
      if (event.type === 'visitEnded') open.delete(event.visitId)
      else open.set(event.visitId, event)
    }
    for (const event of open.values()) {
      const { id: _id, sequence: _sequence, learnerId: _learner, deviceId: _device, attemptId: _attempt, ...context } = event
      const closed = { ...context, type: 'visitEnded', data: { reason: 'unknown' }, recordedAt: now(), id: `${learnerId}:${history.nextSequence}`, sequence: history.nextSequence++, learnerId: event.learnerId, deviceId: event.deviceId } as HistoryEvent
      history.events.push(closed); historyDirty = true
    }
    flushHistory()
  }
  return {
    now, createId, flushHistory, recoverHistory,
    getProjects: () => clone(projects),
    saveProject(projectId: string | undefined, name: string, input: FactoryInput, replaceSnapshotId?: string): ProjectSaveResult {
      if (!validFactoryInput(input)) return { status: 'invalid' }
      const existing = projects.projects.find(p => p.id === projectId)
      if (projectId && !existing) return { status: 'invalid' }
      if (!existing && projects.projects.length >= projectLimits.projects) return { status: 'projectLimit' }
      const time = now(), candidate = clone(projects)
      const project: FactoryProject = existing ? candidate.projects.find(p => p.id === projectId)! : { id: createId(), name: '', world: 'factory', createdAt: time, savedAt: time, nextSequence: 1, snapshots: [] }
      project.name = factoryProjectName(name) || existing?.name || `내 공장 ${projects.projects.length + 1}`
      const latest = project.snapshots.reduce<FactorySnapshot | undefined>((a, b) => !a || b.sequence > a.sequence ? b : a, undefined)
      const unchanged = !!latest && JSON.stringify(latest.input) === JSON.stringify(input)
      if (!unchanged) {
        if (project.nextSequence >= Number.MAX_SAFE_INTEGER) return { status: 'invalid' }
        if (project.snapshots.length >= projectLimits.snapshots) {
          if (!replaceSnapshotId || !project.snapshots.some(v => v.id === replaceSnapshotId)) return { status: 'snapshotLimit' }
          project.snapshots = project.snapshots.filter(v => v.id !== replaceSnapshotId)
        }
        project.snapshots.push({ id: createId(), sequence: project.nextSequence++, documentVersion: 1, rulesVersion: 1, savedAt: time, input: clone(input) })
      }
      if (!unchanged || project.name !== existing?.name) project.savedAt = time
      if (!existing) candidate.projects.push(project)
      const raw = JSON.stringify(candidate), bytes = raw.length * 2
      const otherBytes = preservedBytes + settingsBytes + (progressBytes || (progressWritable ? JSON.stringify(progressDocument()).length * 2 : futureProgressBytes)) + historyBytes
      if (bytes > projectLimits.bytes || (projectsWritable ? bytes : Math.max(projectsBytes, bytes)) + otherBytes > historyLimits.bytes) return { status: 'budget' }
      projects = candidate; projectsBytes = projectsWritable ? bytes : Math.max(projectsBytes, bytes)
      try {
        if (!storage || !projectsWritable) throw Error('project storage unavailable')
        storage.setItem(projectsKey, raw)
        return { status: unchanged ? 'unchanged' : 'saved', project: clone(project) }
      } catch { return { status: 'unavailable', project: clone(project) } }
    },
    deleteProject(id: string): boolean {
      const candidate = { ...projects, projects: projects.projects.filter(p => p.id !== id) }
      try {
        if (!storage || !projectsWritable) return false
        const raw = JSON.stringify(candidate)
        storage.setItem(projectsKey, raw)
        projects = candidate; projectsBytes = raw.length * 2
        return true
      } catch { return false }
    },
    getSeenDemos: () => [...seenDemos],
    markDemoSeen(id: string) { if (!demoIds.includes(id)) return; seenDemos = [...new Set([...seenDemos, id])]; persistSettings() },
    resetDemos() { seenDemos = []; persistSettings() },
    getLanguage: () => language,
    getUnlockAll: () => unlockAll,
    saveUnlockAll(value: boolean) { unlockAll = value; persistSettings() },
    getClearedMissions: () => [...clearedMissions],
    markMissionCleared(id: string) { if (!/^m\d{1,2}$/.test(id) || clearedMissions.includes(id)) return; clearedMissions = [...clearedMissions, id]; persistSettings() },
    saveLanguage(lang: 'ko' | 'en') {
      language = lang
      persistSettings()
    },
    get persistent() { return storage !== undefined && progressWritable && historyWritable },
    clear() {
      if (deletionStorage) {
        if (!deletionStorage.removeItem) return false
        let removed = true
        for (const key of [progressKey, progressV2Key, progressV3Key, progressV4Key, legacyHistoryKey, historyV2Key, historyKey, projectsKey]) {
          try { deletionStorage.removeItem(key) }
          catch { removed = false }
        }
        if (!removed) return false
      }
      projects = { version: 1, projects: [] }; projectsBytes = 0; projectsWritable = true
      progress = empty()
      history = emptyHistory(); historyBytes = 0; historyDirty = false; learnerId = createId(); historyStartedAt = now(); pastDetailsUnavailable = false
      progressWritable = true; historyWritable = true; preservedBytes = 0; identityPersisted = false; progressBytes = 0; recovered = false
      if (clearedMissions.length) { clearedMissions = []; persistSettings() }
      return true
    },
    getProgressDocument: () => clone(progressDocument()),
    getHistory: () => clone(history),
    appendHistory(input: HistoryEventInput, deferred = false): boolean {
      const event = { ...clone(input), learnerId, deviceId: learnerId, id: `${learnerId}:${history.nextSequence}`, sequence: history.nextSequence } as HistoryEvent
      if (!validHistoryEvent(event) || history.rollups.some(r => r.visitId === event.visitId)) return false
      const previous = history.events.filter(e => e.visitId === event.visitId)
      if (previous.some(e => e.type === 'visitEnded') || previous.some(e => e.activityKind !== event.activityKind || e.activityId !== event.activityId || e.unit !== event.unit) || (previous.length > 0 && event.elapsedMs < previous[previous.length - 1].elapsedMs)) return false
      history.events.push(event); history.nextSequence++; historyDirty = true; if (!deferred) flushHistory(); return true
    },
    getProgress: (): Progress => unlockAll ? { ...clone(progress), unlockAll: true } : clone(progress),
    getProgram: (stage: Stage): Program => clone(progress.stages[stage.id]?.lastProgram ?? stage.initialProgram ?? []),
    getDocument: (stage: Stage): ProgramDocument => ({ main: clone(progress.stages[stage.id]?.lastProgram ?? stage.initialProgram ?? []), functions: clone(progress.stages[stage.id] ? progress.stages[stage.id].functions ?? [] : stage.initialFunctions ?? []) }),
    saveProgram(stageId: string, program: ProgramInput) {
      const previous = progress.stages[stageId]
      progress.stages = { ...progress.stages, [stageId]: {
        ...previous, functions: undefined, legacyEvaluationVersion: 1, challenges: previous?.challenges ?? {}, completed: previous?.completed ?? false, bestStars: previous?.bestStars ?? 0, lastProgram: clone(programDocument(program).main), ...(programDocument(program).functions.length ? { functions: clone(programDocument(program).functions) } : {}),
      } }
      persist()
    },
    confirmChallenges(stageId: string, doc: ProgramDocument, runs: import('./types').RunResult[]) {
      const entry = progress.stages[stageId]
      if (!entry?.completed) return []
      const newly: string[] = []
      for (const challenge of stageChallenges(stageId)) {
        const previous = entry.challenges?.[challenge.id]
        const state = evaluateChallenge(challenge, doc, runs, previous, now())
        if (!state) continue
        entry.challenges = { ...entry.challenges, [challenge.id]: state }
        if (state.achievedAt && !(previous?.ruleVersion === state.ruleVersion && previous.achievedAt)) newly.push(challenge.id)
      }
      persist()
      return newly
    },
    completeStage(stageId: string, stars: number, program: ProgramInput) {
      if (!Number.isInteger(stars) || stars < 1 || stars > 3) return
      const previous = progress.stages[stageId]
      progress.stages = { ...progress.stages, [stageId]: {
        ...previous, functions: undefined, legacyEvaluationVersion: 1, completionEvaluationVersion: 2, challenges: previous?.challenges ?? {}, completed: true, bestStars: previous?.bestStars ?? 0, lastProgram: clone(programDocument(program).main), ...(programDocument(program).functions.length ? { functions: clone(programDocument(program).functions) } : {}),
      } }
      persist()
    },
  }
}

export class ProgressRepository {
  private store: ReturnType<typeof makeStore>
  constructor(storage?: ProgressStorage, options: HistoryOptions = {}) { this.store = makeStore(storage, options) }
  get persistent() { return this.store.persistent }
  getProjects = () => this.store.getProjects()
  saveProject = (id: string | undefined, name: string, input: FactoryInput, replaceSnapshotId?: string) => this.store.saveProject(id, name, input, replaceSnapshotId)
  deleteProject = (id: string) => this.store.deleteProject(id)
  getSeenDemos = () => this.store.getSeenDemos()
  markDemoSeen = (id: string) => this.store.markDemoSeen(id)
  resetDemos = () => this.store.resetDemos()
  getLanguage = () => this.store.getLanguage()
  saveLanguage = (lang: 'ko' | 'en') => this.store.saveLanguage(lang)
  getUnlockAll = () => this.store.getUnlockAll()
  saveUnlockAll = (value: boolean) => this.store.saveUnlockAll(value)
  getClearedMissions = () => this.store.getClearedMissions()
  markMissionCleared = (id: string) => this.store.markMissionCleared(id)
  clear = () => this.store.clear()
  getProgressDocument = () => this.store.getProgressDocument()
  getHistory = () => this.store.getHistory()
  recoverHistory = () => this.store.recoverHistory()
  historyNow = () => this.store.now()
  historyId = () => this.store.createId()
  flushHistory = () => this.store.flushHistory()
  appendHistory = (input: HistoryEventInput, deferred = false) => this.store.appendHistory(input, deferred)
  setReview = (id: string, selected: boolean) => {
    const visitId = this.historyId()
    const context = { visitId, activityKind: id.startsWith('b') ? 'bonus' as const : 'puzzle' as const, activityId: id,
      unit: stageUnit(id), recordedAt: this.historyNow(), elapsedMs: 0,
      appVersion: '1.20.0', contentVersion: '1', evaluationVersion: '1' }
    this.appendHistory({ ...context, type: 'reviewChanged', data: { selected } }, true)
    this.appendHistory({ ...context, type: 'visitEnded', data: { reason: 'leave' } })
  }
  getProgress = () => this.store.getProgress()
  getProgram = (stage: Stage) => this.store.getProgram(stage)
  getDocument = (stage: Stage) => this.store.getDocument(stage)
  saveProgram = (id: string, program: ProgramInput) => this.store.saveProgram(id, program)
  confirmChallenges = (id: string, doc: ProgramDocument, runs: import('./types').RunResult[]) => this.store.confirmChallenges(id, doc, runs)
  completeStage = (id: string, stars: number, program: ProgramInput) => this.store.completeStage(id, stars, program)
}
export const createProgressStore = (storage?: ProgressStorage, options: HistoryOptions = {}) => new ProgressRepository(storage, options)
