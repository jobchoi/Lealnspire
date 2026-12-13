/** T84-8 [제안·잠정]. Trusted in-memory state, untrusted JSON bundle input. */
import { validStageDocument } from '../ProgressRepository'
import { validInput } from '../factory/program'
import { validDate } from '../history'
import { playableStages as allStages } from '../stages'
import { challenges } from '../challenges'
import { isRecord, validHistoryEvent } from '../history'
import { parseHistory, summarizeVisit } from '../historySummary'
import type { HistoryEvent, PuzzleHistorySummary } from '../history'
import { syncLimits } from './types'
import type { Bundle, Deletion, Json, MergeResult, Metrics, Receipt, Rejection, ServerState } from './types'

export const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  if (isRecord(v)) return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
  return JSON.stringify(v)
}
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const key = (...parts: (string | number)[]) => JSON.stringify(parts)
const token = (v: unknown): v is string => typeof v === 'string' && /^[\w.:-]{1,128}$/.test(v)
const positive = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) > 0
const nonnegative = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0
const exact = (v: object, fields: string) => Object.keys(v).every(k => fields.split(' ').includes(k))
function json(v: unknown, depth = 0): v is Json {
  if (depth > 32) return false
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return true
  if (typeof v === 'number') return Number.isFinite(v)
  if (Array.isArray(v)) return Array.from(v).every(x => json(x, depth + 1))
  return isRecord(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null) && Object.values(v).every(x => json(x, depth + 1))
}
/** Count serialized UTF-8 bytes without browser/platform encoders. */
export function bundleBytes(value: unknown): number {
  const raw = JSON.stringify(value)
  let bytes = 0
  for (const char of raw) {
    const cp = char.codePointAt(0)!
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return bytes
}
export function validateBundle(input: unknown): Rejection | null {
  try {
    if (!json(input) || !isRecord(input)) return 'invalid'
    if (input.schemaVersion !== 1) return 'schemaVersion'
    if (bundleBytes(input) > syncLimits.bytes || Array.isArray(input.events) && input.events.length > syncLimits.events) return 'tooLarge'
    if (!exact(input, 'schemaVersion id learnerId deviceId originId generation deviceSequence events summaries progress revisions snapshots projectDeletions missingRanges')
      || !['id', 'learnerId', 'deviceId', 'originId'].every(k => token(input[k])) || !positive(input.generation) || !positive(input.deviceSequence)
      || !['events', 'summaries', 'progress', 'revisions', 'snapshots', 'projectDeletions', 'missingRanges'].every(k => Array.isArray(input[k]))) return 'invalid'
    const b = input as unknown as Bundle
    if (!b.events.every(e => validHistoryEvent(e) && e.learnerId === b.originId && e.deviceId === b.originId)) return 'invalid'
    if (!b.summaries.every(s => isRecord(s) && exact(s, 'id visitId revision fromSequence throughSequence from to summary') && token(s.id) && token(s.visitId) && positive(s.revision) && (s.fromSequence === undefined || positive(s.fromSequence) && positive(s.throughSequence) && s.fromSequence <= s.throughSequence) && positive(s.throughSequence)
      && parseHistory(JSON.stringify({ version: 3, events: [], rollups: [{ visitId: s.visitId, throughSequence: s.throughSequence, from: s.from, to: s.to, summary: s.summary }] })).rollups.length === 1)) return 'invalid'
    if (!b.progress.every(p => isRecord(p) && exact(p, 'stageId completed legacyStars challenges') && token(p.stageId) && typeof p.completed === 'boolean'
      && (p.legacyStars === undefined || isRecord(p.legacyStars) && exact(p.legacyStars, 'evaluationVersion value') && positive(p.legacyStars.evaluationVersion) && nonnegative(p.legacyStars.value) && p.legacyStars.value <= 3)
      && Array.isArray(p.challenges) && p.challenges.every(c => isRecord(c) && exact(c, 'id ruleVersion achieved partial') && token(c.id) && positive(c.ruleVersion) && typeof c.achieved === 'boolean' && Array.isArray(c.partial) && c.partial.every(token)))) return 'invalid'
    if (!b.revisions.every(r => isRecord(r) && exact(r, 'id target targetId parents content') && token(r.id) && ['code', 'name'].includes(r.target) && token(r.targetId) && Array.isArray(r.parents) && r.parents.every(token) && new Set(r.parents).size === r.parents.length && !r.parents.includes(r.id) && json(r.content)
      && (r.target !== 'code' || allStages.some(stage => stage.id === r.targetId) && isRecord(r.content) && exact(r.content, 'main functions') && validStageDocument(r.content, r.targetId))
      && (r.target !== 'name' || typeof r.content === 'string' && r.content.length > 0 && Array.from(r.content).length <= 20))) return 'invalid'
    if (!b.snapshots.every(s => isRecord(s) && exact(s, 'projectId id content') && token(s.projectId) && token(s.id) && isRecord(s.content) && exact(s.content, 'id sequence documentVersion rulesVersion savedAt input') && s.content.id === s.id && positive(s.content.sequence) && s.content.documentVersion === 1 && s.content.rulesVersion === 1 && validDate(s.content.savedAt) && validInput(s.content.input))) return 'invalid'
    if (!b.projectDeletions.every(d => isRecord(d) && exact(d, 'projectId') && token(d.projectId))) return 'invalid'
    if (!b.missingRanges.every(r => isRecord(r) && exact(r, 'fromSequence throughSequence') && positive(r.fromSequence) && positive(r.throughSequence) && r.fromSequence <= r.throughSequence)) return 'invalid'
    return null
  } catch { return 'invalid' }
}
export function emptyServer(learnerId: string, generation = 1): ServerState {
  if (!token(learnerId) || !positive(generation)) throw Error('invalid server identity')
  return { learnerId, generation, deletion: null, bundles: [] }
}
export function receiptFor(b: Bundle): Receipt {
  return { id: b.id, learnerId: b.learnerId, deviceId: b.deviceId, originId: b.originId, generation: b.generation, deviceSequence: b.deviceSequence }
}
function checkFacts(bundles: Bundle[]): Rejection | null {
  const identities = new Map<string, string>()
  const visits = new Map<string, { events: HistoryEvent[]; summaries: Bundle['summaries'] }>()
  const revisions = new Map<string, Bundle['revisions'][number]>()
  let conflict = false
  const remember = (id: string, v: unknown) => {
    const contents = canonical(v), previous = identities.get(id)
    if (previous !== undefined && previous !== contents) conflict = true
    identities.set(id, contents)
  }
  for (const b of bundles) {
    remember(key('bundle', b.id), b)
    remember(key('sequence', b.deviceId, b.deviceSequence), b)
    for (const e of b.events) {
      remember(key('event', b.originId, e.id), e)
      remember(key('event-sequence', b.originId, e.sequence), e)
      const id = key(b.originId, e.visitId), v = visits.get(id) ?? { events: [], summaries: [] }
      if (!v.events.some(x => x.id === e.id)) v.events.push(e)
      visits.set(id, v)
    }
    for (const s of b.summaries) {
      remember(key('summary', b.originId, s.id, s.revision), s)
      remember(key('summary-visit', b.originId, s.id), s.visitId)
      const id = key(b.originId, s.visitId), v = visits.get(id) ?? { events: [], summaries: [] }
      v.summaries.push(s); visits.set(id, v)
    }
    for (const r of b.revisions) { remember(key('revision', r.id), r); revisions.set(r.id, r) }
    for (const s of b.snapshots) remember(key('snapshot', s.projectId, s.id), s)
  }
  if (conflict) return 'identityConflict'
  for (const v of visits.values()) {
    const events = [...v.events].sort((a, b) => a.sequence - b.sequence)
    const parsed = parseHistory(JSON.stringify({ version: 3, events, rollups: [] }))
    if (parsed.events.length !== events.length) return 'inconsistent'
    const first = v.summaries[0]
    if (first) {
      const context = (s: PuzzleHistorySummary) => key(s.activityKind, s.activityId, s.unit)
      if (v.summaries.some(s => s.id !== first.id || s.fromSequence !== first.fromSequence || s.throughSequence !== first.throughSequence || s.from !== first.from || s.to !== first.to || context(s.summary) !== context(first.summary))) return 'inconsistent'
      if (events.some(e => (first.fromSequence !== undefined && e.sequence < first.fromSequence) || e.sequence > first.throughSequence || key(e.activityKind, e.activityId, e.unit) !== context(first.summary))) return 'inconsistent'
    }
  }
  const done = new Set<string>(), active = new Set<string>()
  const acyclic = (id: string): boolean => {
    if (active.has(id)) return false
    if (done.has(id)) return true
    const r = revisions.get(id)
    if (!r) return true // Parent may arrive later.
    active.add(id)
    for (const p of r.parents) {
      const parent = revisions.get(p)
      if (parent && (parent.target !== r.target || parent.targetId !== r.targetId)) return false
      if (!acyclic(p)) return false
    }
    active.delete(id); done.add(id); return true
  }
  for (const id of revisions.keys()) if (!acyclic(id)) return 'inconsistent'
  return null
}
export function mergeBundle(state: ServerState, input: unknown): MergeResult {
  const reject = (rejection: Rejection): MergeResult => ({ state, receipt: null, rejection, cleanup: [] })
  const invalid = validateBundle(input)
  if (invalid) return reject(invalid)
  const b = input as Bundle
  if (b.learnerId !== state.learnerId) return reject('learner')
  if (b.generation !== state.generation) return reject('generation')
  if (state.deletion) return reject('deleted')
  const bundles = [...state.bundles, b]
  const error = checkFacts(bundles)
  if (error) return reject(error)
  const next = copy({ ...state, bundles: [...new Map(bundles.map(x => [x.id, x])).values()].sort((a, b) => compare(a.id, b.id)) })
  return { state: next, receipt: receiptFor(b), rejection: null, cleanup: projectState(next).cleanup }
}
/** Apply only after authorization; persist this minimal ledger independently of backups. */
export function applyDeletion(state: ServerState, deletion: Deletion): ServerState {
  if (!token(deletion.id) || deletion.learnerId !== state.learnerId || !positive(deletion.generation)) throw Error('invalid deletion')
  if (deletion.generation <= state.generation) {
    if (state.deletion && canonical(state.deletion) === canonical(deletion)) return copy(state)
    throw Error('deletion must advance generation')
  }
  return { learnerId: state.learnerId, generation: deletion.generation, deletion: copy(deletion), bundles: [] }
}

/** Deterministic semantic view, independent of receipt order and wall clocks. */
export function projectState(state: ServerState) {
  const stages = new Map<string, { completed: boolean; stars: Map<number, number>; challenges: Map<string, { id: string; ruleVersion: number; achieved: boolean; partial: string[] }> }>()
  const visits = new Map<string, { originId: string; visitId: string; events: Map<string, HistoryEvent>; summaries: Bundle['summaries'] }>()
  const revisions = new Map<string, Bundle['revisions'][number]>()
  const snapshots = new Map<string, Bundle['snapshots'][number]>()
  const deletedProjects = new Set<string>(), missing = new Map<string, { originId: string; fromSequence: number; throughSequence: number }>()
  for (const b of state.bundles) {
    for (const p of b.progress) {
      const s = stages.get(p.stageId) ?? { completed: false, stars: new Map(), challenges: new Map() }
      s.completed ||= p.completed
      if (p.legacyStars) s.stars.set(p.legacyStars.evaluationVersion, Math.max(s.stars.get(p.legacyStars.evaluationVersion) ?? 0, p.legacyStars.value))
      for (const c of p.challenges) {
        const id = key(c.id, c.ruleVersion), previous = s.challenges.get(id)
        const partial = [...new Set([...(previous?.partial ?? []), ...c.partial])].sort()
        const definition = challenges.find(x => x.stageId === p.stageId && x.id === c.id && x.ruleVersion === c.ruleVersion)
        const required = definition?.kind === 'bothTurns' ? ['turnLeft', 'turnRight'] : definition?.kind === 'bothDirections' ? ['front', 'back'] : []
        s.challenges.set(id, { id: c.id, ruleVersion: c.ruleVersion, achieved: c.achieved || !!previous?.achieved || required.length > 0 && required.every(x => partial.includes(x)), partial })
      }
      stages.set(p.stageId, s)
    }
    const visit = (visitId: string) => {
      const id = key(b.originId, visitId)
      const v: { originId: string; visitId: string; events: Map<string, HistoryEvent>; summaries: Bundle['summaries'] } = visits.get(id) ?? { originId: b.originId, visitId, events: new Map(), summaries: [] }
      visits.set(id, v); return v
    }
    for (const e of b.events) visit(e.visitId).events.set(e.id, e)
    for (const s of b.summaries) visit(s.visitId).summaries.push(s)
    for (const r of b.revisions) revisions.set(r.id, r)
    for (const s of b.snapshots) snapshots.set(key(s.projectId, s.id), s)
    for (const d of b.projectDeletions) deletedProjects.add(d.projectId)
    for (const r of b.missingRanges) missing.set(key(b.originId, r.fromSequence, r.throughSequence), { originId: b.originId, ...r })
  }
  const sort = <T,>(values: T[]): T[] => values.sort((a, b) => compare(canonical(a), canonical(b)))
  const history = sort([...visits.values()].map(v => {
    const summary = [...v.summaries].sort((a, b) => b.revision - a.revision)[0]
    return { originId: v.originId, visitId: v.visitId, summarized: !!summary,
      coverage: summary ? { id: summary.id, revision: summary.revision, ...(summary.fromSequence === undefined ? {} : { fromSequence: summary.fromSequence }), throughSequence: summary.throughSequence, from: summary.from, to: summary.to } : null,
      summary: summary ? summary.summary : summarizeVisit([...v.events.values()]) }
  }))
  const metrics = history.reduce<Metrics>((a, v) => ({ attempts: a.attempts + v.summary.attempts, activityMs: a.activityMs + v.summary.activityMs, hint1Attempts: a.hint1Attempts + v.summary.hint1Attempts, hint2Attempts: a.hint2Attempts + v.summary.hint2Attempts }), { attempts: 0, activityMs: 0, hint1Attempts: 0, hint2Attempts: 0 })
  const allRevisions = [...revisions.values()]
  const heads = allRevisions.filter(r => !(r.target === 'name' && deletedProjects.has(r.targetId)) && !allRevisions.some(child => child.parents.includes(r.id)))
  const visibleSnapshots = [...snapshots.values()].filter(s => !deletedProjects.has(s.projectId))
  const projectIds = [...new Set([...visibleSnapshots.map(s => s.projectId), ...heads.filter(r => r.target === 'name').map(r => r.targetId)])].sort()
  const cleanup = projectIds.filter(id => visibleSnapshots.filter(s => s.projectId === id).length > syncLimits.snapshots).map(id => `snapshots:${id}`)
  if (projectIds.length > syncLimits.projects) cleanup.push('projects')
  return copy({ learnerId: state.learnerId, generation: state.generation, deletion: state.deletion,
    progress: sort([...stages].map(([stageId, s]) => ({ stageId, completed: s.completed, stars: sort([...s.stars].map(([evaluationVersion, value]) => ({ evaluationVersion, value }))), challenges: sort([...s.challenges.values()]) }))),
    history, metrics, heads: sort(heads), missingParents: [...new Set(allRevisions.flatMap(r => r.parents.filter(p => !revisions.has(p))))].sort(),
    snapshots: sort(visibleSnapshots), deletedProjects: [...deletedProjects].sort(), missingRanges: sort([...missing.values()]), cleanup: cleanup.sort() })
}
