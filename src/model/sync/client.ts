/** T84-8 [제안·잠정]. Pure queue transitions; caller supplies IDs and monotonic time. */
import { canonical, copy, receiptFor, validateBundle } from './merge'
import type { BundleData, MergeResult, QueueState } from './types'

export function emptyQueue(learnerId: string, deviceId: string, originId: string, generation = 1): QueueState {
  const q = { learnerId, deviceId, originId, generation, nextSequence: 1, pending: [] }
  // Reuse the exact wire validator rather than a second identity policy.
  enqueue(q, 'validation', { events: [], summaries: [], progress: [], revisions: [], snapshots: [], projectDeletions: [], missingRanges: [] })
  return q
}
export function enqueue(queue: QueueState, id: string, data: BundleData): QueueState {
  if (queue.pending.some(p => p.bundle.id === id)) throw Error('duplicate pending bundle id')
  const bundle = { ...data, schemaVersion: 1 as const, id, learnerId: queue.learnerId, deviceId: queue.deviceId, originId: queue.originId, generation: queue.generation, deviceSequence: queue.nextSequence }
  const error = validateBundle(bundle)
  if (error) throw Error(error)
  return copy({ ...queue, nextSequence: queue.nextSequence + 1, pending: [...queue.pending, { bundle, attempts: 0, retryAt: 0, blocked: null }] })
}
export function nextTransmission(queue: QueueState, now: number) {
  if (!Number.isSafeInteger(now) || now < 0 || now > Number.MAX_SAFE_INTEGER - 60_000) throw Error('invalid monotonic time')
  const next = copy(queue), entry = next.pending.find(p => !p.blocked && p.retryAt <= now)
  if (!entry) return { queue: next, bundle: null }
  entry.attempts++
  entry.retryAt = now + Math.min(60_000, 1000 * 2 ** Math.min(entry.attempts - 1, 6))
  return { queue: next, bundle: copy(entry.bundle) }
}
export function receive(queue: QueueState, sentId: string, response: Pick<MergeResult, 'receipt' | 'rejection'>): QueueState {
  const next = copy(queue), entry = next.pending.find(p => p.bundle.id === sentId)
  if (!entry) return next
  if (response.receipt && response.rejection === null && canonical(response.receipt) === canonical(receiptFor(entry.bundle))) {
    next.pending = next.pending.filter(p => p !== entry)
  } else if (response.receipt === null && response.rejection) entry.blocked = response.rejection
  return next
}
