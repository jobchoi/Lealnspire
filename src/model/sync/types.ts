/** T84-8 [제안·잠정]. In-memory protocol model; never a storage or network adapter. */
import type { HistoryEvent, PuzzleHistorySummary } from '../history'

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export type Generation = number
export const syncLimits = { events: 100, bytes: 256 * 1024, projects: 20, snapshots: 5 } as const
export type Metrics = { attempts: number; activityMs: number; hint1Attempts: number; hint2Attempts: number }
export type SyncSummary = {
  id: string; visitId: string; revision: number; fromSequence?: number; throughSequence: number; from: string; to: string
  summary: PuzzleHistorySummary
}
export type ProgressChange = {
  stageId: string; completed: boolean
  legacyStars?: { evaluationVersion: number; value: number }
  challenges: { id: string; ruleVersion: number; achieved: boolean; partial: string[] }[]
}
/** Whole-code revisions; parents are causal IDs, never wall-clock times. */
export type Revision = { id: string; target: 'code' | 'name'; targetId: string; parents: string[]; content: Json }
export type Snapshot = { projectId: string; id: string; content: Json }
export type ProjectDeletion = { projectId: string }
export type MissingRange = { fromSequence: number; throughSequence: number }
export type BundleData = {
  events: HistoryEvent[]; summaries: SyncSummary[]; progress: ProgressChange[]
  revisions: Revision[]; snapshots: Snapshot[]; projectDeletions: ProjectDeletion[]; missingRanges: MissingRange[]
}
export type Bundle = BundleData & {
  schemaVersion: 1; id: string; learnerId: string; deviceId: string; originId: string
  generation: Generation; deviceSequence: number
}
export type Deletion = { id: string; learnerId: string; generation: Generation }
export type Receipt = Pick<Bundle, 'id' | 'learnerId' | 'deviceId' | 'originId' | 'generation' | 'deviceSequence'>
export type ServerState = {
  learnerId: string; generation: Generation; deletion: Deletion | null; bundles: Bundle[]
}
export type Rejection = 'invalid' | 'schemaVersion' | 'tooLarge' | 'learner' | 'generation' | 'deleted' | 'identityConflict' | 'inconsistent'
export type MergeResult = { state: ServerState; receipt: Receipt | null; rejection: Rejection | null; cleanup: string[] }
export type QueueState = {
  learnerId: string; deviceId: string; originId: string; generation: Generation; nextSequence: number
  pending: { bundle: Bundle; attempts: number; retryAt: number; blocked: Rejection | null }[]
}
export const emptyData = (): BundleData => ({ events: [], summaries: [], progress: [], revisions: [], snapshots: [], projectDeletions: [], missingRanges: [] })
