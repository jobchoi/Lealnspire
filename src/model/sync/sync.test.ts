import { describe, expect, it } from 'vitest'
import type { HistoryEvent } from '../history'
import { parseHistory, summarizeVisit } from '../historySummary'
import { emptyData, syncLimits } from './types'
import type { Bundle, BundleData, Json, QueueState, ServerState, SyncSummary } from './types'
import { applyDeletion, bundleBytes, canonical, copy, emptyServer, mergeBundle, projectState } from './merge'
import { emptyQueue, enqueue, nextTransmission, receive } from './client'

const code = (type?: 'turnLeft' | 'turnRight') => ({ main: type ? [{ id: 'block', type }] : [], functions: [] })
const snapshot = (id: string, sequence = 1) => ({ id, sequence, documentVersion: 1, rulesVersion: 1, savedAt: '2026-11-20T00:00:00.000Z', input: { start: { belt: [], piles: { leaf: [], moon: [], sun: [] } }, program: code(), orders: [], target: 0, signals: [] } })
const bundle = (id: string, data: Partial<BundleData> = {}, deviceId = 'device-a', sequence = 1): Bundle => ({
  schemaVersion: 1, id, learnerId: 'server-learner', deviceId, originId: `origin-${deviceId}`, generation: 1, deviceSequence: sequence, ...emptyData(), ...data,
})
function visit(origin = 'origin-device-a', visitId = 'visit-1', offset = 0): HistoryEvent[] {
  const base = { learnerId: origin, deviceId: origin, visitId, activityKind: 'puzzle' as const, activityId: '2', unit: 1,
    recordedAt: '2026-11-20T00:00:00.000Z', elapsedMs: 2000, appVersion: '1.26.0', contentVersion: '1', evaluationVersion: '1' }
  const events: HistoryEvent[] = [
    { ...base, type: 'visitStarted', data: {} },
    { ...base, type: 'hintShown', data: { step: 1, first: true } },
    { ...base, type: 'hintShown', data: { step: 2, first: true } },
    { ...base, type: 'attemptStarted', attemptId: 'attempt-1', data: { revision: 1, mode: 'auto', changed: true } },
    { ...base, type: 'executionCalculated', attemptId: 'attempt-1', data: { result: 'success', variants: ['success'], failedVariant: null } },
    { ...base, type: 'resultReached', attemptId: 'attempt-1', data: {} },
    { ...base, type: 'completionConfirmed', attemptId: 'attempt-1', data: { first: true } },
    { ...base, type: 'timeSegment', data: { startMs: 0, endMs: 2000, lastInputMs: 0, visible: true, mode: 'activity' } },
    { ...base, type: 'visitEnded', data: { reason: 'leave' } },
  ].map((e, i) => ({ ...e, id: `${visitId}-${i + offset + 1}`, sequence: i + offset + 1 })) as HistoryEvent[]
  return events
}
const rollup = (events: HistoryEvent[], revision = 1) => ({ id: `summary-${events[0].visitId}`, visitId: events[0].visitId, revision,
  from: events[0].recordedAt, to: events[events.length - 1].recordedAt, fromSequence: events[0].sequence, throughSequence: events[events.length - 1].sequence, summary: summarizeVisit(events) })
const progress = (completed = true, partial: string[] = [], achieved = false, ruleVersion = 1) => ({ stageId: '2', completed,
  legacyStars: { evaluationVersion: 1, value: 2 }, challenges: [{ id: 'both-turns', ruleVersion, achieved, partial }] })
function mergeAll(bundles: Bundle[], initial = emptyServer('server-learner')): ServerState {
  return bundles.reduce((state, b) => {
    const result = mergeBundle(state, b)
    expect(result.rejection).toBeNull()
    expect(result.receipt).not.toBeNull()
    return result.state
  }, initial)
}
const frozen = <T,>(v: T): T => {
  if (v && typeof v === 'object') { Object.values(v).forEach(frozen); Object.freeze(v) }
  return v
}

describe('T84-8 proposed server merge', () => {
  it('round trips compacted v3 rollups without a starting sequence in either arrival order', () => {
    const events = visit()
    const parsed = parseHistory(JSON.stringify({ version: 3, events: [], rollups: [{ visitId: events[0].visitId, from: events[0].recordedAt, to: events[8].recordedAt, throughSequence: events[8].sequence, summary: summarizeVisit(events) }] }))
    expect(parsed.rollups).toHaveLength(1)
    const summary = bundle('compact', { summaries: [{ id: 'rollup', revision: 1, ...parsed.rollups[0] }] })
    const detail = { ...bundle('import', { events }, 'device-b'), originId: summary.originId }
    const other = bundle('other-device', { events: visit('origin-device-b') }, 'device-b', 2)
    const result = projectState(mergeAll([summary, detail, other, summary]))
    expect(result).toEqual(projectState(mergeAll([other, detail, summary])))
    expect(result.metrics.attempts).toBe(2)
    expect(result.history.find(v => v.originId === summary.originId)?.coverage).toMatchObject({ from: parsed.rollups[0].from, to: parsed.rollups[0].to })
  })

  it('rejects corrupted or unsupported code and snapshots atomically', () => {
    const state = frozen(emptyServer('server-learner'))
    const good = snapshot('s')
    expect(mergeBundle(state, bundle('good', { revisions: [{ id: 'r', target: 'code', targetId: '2', parents: [], content: code() }], snapshots: [{ projectId: 'p', id: 's', content: good }] })).rejection).toBeNull()
    for (const content of [null, {}, { ...good, documentVersion: 999 }, { ...good, rulesVersion: 999 }]) {
      const result = mergeBundle(state, bundle('bad', { snapshots: [{ projectId: 'p', id: 's', content }] }))
      expect(result.rejection).toBe('invalid'); expect(result.state).toBe(state)
    }
    for (const content of [null, {}, { main: [], functions: [], documentVersion: 999 }] as Json[]) {
      const result = mergeBundle(state, bundle('bad', { revisions: [{ id: 'r', target: 'code', targetId: '2', parents: [], content }] }))
      expect(result.rejection).toBe('invalid'); expect(result.state).toBe(state)
    }
  })

  it('reflects ten retries and a lost receipt exactly once, including summaries', () => {
    const events = visit(), b = bundle('retry', { events, summaries: [rollup(events)], progress: [progress()] })
    const state = mergeAll(Array.from({ length: 10 }, () => b))
    expect(state.bundles).toHaveLength(1)
    expect(projectState(state).metrics).toEqual({ attempts: 1, activityMs: 2000, hint1Attempts: 1, hint2Attempts: 1 })
    expect(projectState(state).progress[0].completed).toBe(true)
    expect(mergeBundle(state, b).receipt).toEqual(mergeBundle(emptyServer('server-learner'), b).receipt)
  })

  it('deduplicates events repeated in a different bundle, even from another importing device', () => {
    const events = visit(), a = bundle('a', { events }), b = { ...bundle('b', { events }, 'device-b'), originId: a.originId }
    expect(projectState(mergeAll([a, b])).metrics.attempts).toBe(1)
    expect(projectState(mergeAll([a, b])).history).toHaveLength(1)
  })

  it('preserves concurrent documents, completion and challenge evidence despite clock skew', () => {
    const a = bundle('a', { events: visit(), progress: [progress(true, ['turnLeft'])], revisions: [{ id: 'edit-a', target: 'code', targetId: '2', parents: ['base'], content: code('turnLeft') }] })
    const events = visit('origin-device-b').map(e => ({ ...e, recordedAt: '2026-11-19T00:00:00.000Z' }))
    const b = bundle('b', { events, progress: [progress(false, ['turnRight'])], revisions: [{ id: 'edit-b', target: 'code', targetId: '2', parents: ['base'], content: code('turnRight') }] }, 'device-b')
    const base = bundle('base', { revisions: [{ id: 'base', target: 'code', targetId: '2', parents: [], content: code() }] }, 'device-a', 2)
    const state = mergeAll([b, a, base]), view = projectState(state)
    expect(view.progress[0].completed).toBe(true)
    expect(view.progress[0].challenges[0]).toEqual({ id: 'both-turns', ruleVersion: 1, achieved: true, partial: ['turnLeft', 'turnRight'] })
    expect(view.heads).toEqual(expect.arrayContaining([a.revisions[0], b.revisions[0]]))
    expect(view.heads).toHaveLength(2)
    expect(view.missingParents).toEqual([])
    const resolution = bundle('resolve', { revisions: [{ id: 'chosen', target: 'code', targetId: '2', parents: ['edit-a', 'edit-b'], content: a.revisions[0].content }] }, 'device-a', 3)
    expect(projectState(mergeAll([resolution, b, a, base])).heads).toEqual(resolution.revisions)
  })

  it('keeps legacy stars and challenge evidence separate by version and preserves achieved facts', () => {
    const a = bundle('a', { progress: [progress(true, ['turnLeft'], true)] })
    const b = bundle('b', { progress: [{ ...progress(false, ['turnRight'], false, 2), legacyStars: { evaluationVersion: 2, value: 1 } }, { ...progress(false), legacyStars: { evaluationVersion: 1, value: 3 } }] }, 'device-b')
    const view = projectState(mergeAll([a, b]))
    expect(view.progress[0].stars).toEqual([{ evaluationVersion: 1, value: 3 }, { evaluationVersion: 2, value: 1 }])
    expect(view.progress[0].challenges.find(c => c.ruleVersion === 1)!.achieved).toBe(true)
    expect(view.progress[0].challenges.find(c => c.ruleVersion === 2)!.achieved).toBe(false)
    const unknown = bundle('unknown', { progress: [{ ...progress(), challenges: [{ id: 'unknown', ruleVersion: 1, achieved: false, partial: ['turnLeft', 'turnRight'] }] }] }, 'device-a', 2)
    expect(projectState(mergeAll([unknown])).progress[0].challenges[0].achieved).toBe(false)
  })

  it('applies the registered both-directions rule but never infers shorter from partial tokens', () => {
    const b = bundle('directions', { progress: [
      { stageId: 'u11-1', completed: true, challenges: [{ id: 'both-directions', ruleVersion: 1, achieved: false, partial: ['front', 'back'] }] },
      { stageId: 'u2-1', completed: true, challenges: [{ id: 'shorter', ruleVersion: 1, achieved: false, partial: ['front', 'back'] }] },
    ] })
    const view = projectState(mergeAll([b]))
    expect(view.progress.find(p => p.stageId === 'u11-1')!.challenges[0].achieved).toBe(true)
    expect(view.progress.find(p => p.stageId === 'u2-1')!.challenges[0].achieved).toBe(false)
  })

  it('joins after seven offline days without fabricating missing detail or double counting', () => {
    const old = visit(), recent = visit('origin-device-a', 'visit-new', 100).map(e => ({ ...e, recordedAt: '2026-11-27T00:00:00.000Z' }))
    const summary = bundle('summary', { summaries: [rollup(old)], missingRanges: [{ fromSequence: 10, throughSequence: 100 }] })
    const details = bundle('detail', { events: [...old.slice(0, 3), ...recent] }, 'device-a', 2)
    const view = projectState(mergeAll([details, summary]))
    expect(view.metrics).toEqual({ attempts: 2, activityMs: 4000, hint1Attempts: 2, hint2Attempts: 2 })
    expect(view.history.filter(v => v.summarized)).toHaveLength(1)
    expect(view.missingRanges).toEqual([{ originId: 'origin-device-a', fromSequence: 10, throughSequence: 100 }])
  })

  it('uses one latest whole-visit summary regardless of detail and revision arrival order', () => {
    const events = visit(), s1 = rollup(events), s2 = { ...rollup(events, 2), summary: { ...s1.summary, activityMs: 1900 } }
    const batches = [bundle('s1', { summaries: [s1] }), bundle('s2', { summaries: [s2] }, 'device-a', 2), bundle('detail', { events }, 'device-a', 3)]
    const expected = projectState(mergeAll(batches))
    expect(expected.metrics).toEqual({ attempts: 1, activityMs: 1900, hint1Attempts: 1, hint2Attempts: 1 })
    expect(projectState(mergeAll([...batches].reverse()))).toEqual(expected)
  })

  it('allows reversed device/event order and isolates identical visit IDs from different origins', () => {
    const a = bundle('a', { events: visit().slice(4) }, 'device-a', 2)
    const b = bundle('b', { events: visit().slice(0, 4) })
    const c = bundle('c', { events: visit('origin-device-b') }, 'device-b')
    expect(projectState(mergeAll([a, c, b])).metrics.attempts).toBe(2)
    expect(projectState(mergeAll([b, a, c]))).toEqual(projectState(mergeAll([a, c, b])))
  })

  it('rejects old generations after deletion and reapplies a deletion ledger to a restored backup', () => {
    const b = bundle('a', { events: visit(), progress: [progress()], snapshots: [{ projectId: 'p', id: 's', content: snapshot('s') }] })
    const backup = mergeAll([b]), deletion = { id: 'delete-1', learnerId: 'server-learner', generation: 2 }
    const state = applyDeletion(backup, deletion)
    expect(state.bundles).toEqual([])
    expect(mergeBundle(state, b).rejection).toBe('generation')
    expect(mergeBundle(state, { ...b, generation: 2 }).rejection).toBe('deleted')
    expect(applyDeletion(state, deletion)).toEqual(state)
    expect(applyDeletion(backup, deletion)).toEqual(state)
    expect(projectState(state).history).toEqual([])
    expect(() => applyDeletion(backup, { ...deletion, generation: 1 })).toThrow()
    expect(() => applyDeletion(backup, { ...deletion, learnerId: 'other' })).toThrow()
  })

  it('requests cleanup for six snapshots or 21 projects, then lets project deletion dominate old uploads', () => {
    const snapshots = Array.from({ length: 6 }, (_, i) => ({ projectId: 'p', id: `s-${i}`, content: snapshot(`s-${i}`, i + 1) }))
    const a = bundle('a', { snapshots: snapshots.slice(0, 3) }), b = bundle('b', { snapshots: snapshots.slice(3) }, 'device-b')
    const state = mergeAll([a, b]), view = projectState(state)
    expect(view.snapshots).toHaveLength(6)
    expect(view.cleanup).toEqual(['snapshots:p'])
    const d = bundle('delete', { projectDeletions: [{ projectId: 'p' }] }, 'device-a', 2)
    expect(projectState(mergeAll([d, b, a])).snapshots).toEqual([])
    expect(projectState(mergeAll([a, b, d]))).toEqual(projectState(mergeAll([d, b, a])))
    const many = bundle('many', { snapshots: Array.from({ length: 21 }, (_, i) => ({ projectId: `p-${i}`, id: 'save', content: snapshot('save') })) })
    expect(mergeBundle(emptyServer('server-learner'), many).cleanup).toEqual(['projects'])
  })

  it('preserves concurrent names and hides them after project deletion', () => {
    const a = bundle('a', { revisions: [{ id: 'n1', target: 'name', targetId: 'p', parents: [], content: 'First' }] })
    const b = bundle('b', { revisions: [{ id: 'n2', target: 'name', targetId: 'p', parents: [], content: 'Second' }] }, 'device-b')
    expect(projectState(mergeAll([a, b])).heads).toHaveLength(2)
    const d = bundle('d', { projectDeletions: [{ projectId: 'p' }] }, 'device-a', 2)
    expect(projectState(mergeAll([d, a, b])).heads).toEqual([])
  })

  it('rejects identity reuse with different content atomically, including conflicts within one bundle', () => {
    const events = visit(), base = bundle('base', { events, summaries: [rollup(events)], revisions: [{ id: 'r', target: 'code', targetId: '2', parents: [], content: code() }], snapshots: [{ projectId: 'p', id: 's', content: snapshot('s') }] })
    const state = frozen(mergeAll([base]))
    const cases: Bundle[] = [
      { ...base, progress: [progress()] },
      bundle('sequence', {}, 'device-a', 1),
      bundle('event', { events: [{ ...events[0], recordedAt: '2026-11-21T00:00:00.000Z' }] }, 'device-a', 2),
      bundle('event-sequence', { events: [{ ...events[0], id: 'different-event' }] }, 'device-a', 2),
      bundle('revision', { revisions: [{ ...base.revisions[0], content: code('turnLeft') }] }, 'device-a', 2),
      bundle('snapshot', { snapshots: [{ ...base.snapshots[0], content: snapshot('s', 2) }] }, 'device-a', 2),
      bundle('summary', { summaries: [{ ...base.summaries[0], summary: { ...base.summaries[0].summary, attempts: 99 } }] }, 'device-a', 2),
      bundle('within', { events: [events[0], { ...events[0], id: 'other' }] }, 'device-a', 2),
    ]
    for (const b of cases) {
      const result = mergeBundle(state, b)
      expect(result.rejection).toBe('identityConflict')
      expect(result.receipt).toBeNull()
      expect(result.state).toBe(state)
    }
  })

  it('rejects revision cycles, wrong-target parents and inconsistent visit summary coverage', () => {
    const events = visit(), summary = rollup(events)
    const a = bundle('a', { revisions: [{ id: 'a', target: 'code', targetId: '2', parents: ['b'], content: code() }] })
    const state = mergeAll([a])
    const bad = [
      bundle('cycle', { revisions: [{ id: 'b', target: 'code', targetId: '2', parents: ['a'], content: code() }] }, 'device-a', 2),
      bundle('target', { revisions: [{ id: 'b', target: 'name', targetId: 'p', parents: [], content: 'Name' }] }, 'device-a', 2),
    ]
    for (const b of bad) expect(mergeBundle(state, b).rejection).toBe('inconsistent')
    const withSummary = mergeAll([bundle('summary', { summaries: [summary] })])
    const cases = [
      bundle('range', { summaries: [{ ...summary, revision: 2, throughSequence: 10 }] }, 'device-a', 2),
      bundle('outside', { events: [{ ...events[8], id: 'late', sequence: 10 }] }, 'device-a', 2),
      bundle('context', { events: [{ ...events[0], activityId: '3' }] }, 'device-a', 2),
    ]
    for (const b of cases) expect(mergeBundle(withSummary, b).rejection).toBe('inconsistent')
    // Contract: revisions of one visit summary must agree on whether fromSequence is present, in either arrival order.
    const compacted: SyncSummary = { ...summary, revision: 2 }
    delete compacted.fromSequence
    const withStart = bundle('with-start', { summaries: [summary] }), withoutStart = bundle('without-start', { summaries: [compacted] }, 'device-a', 2)
    for (const [first, second] of [[withStart, withoutStart], [{ ...withoutStart, deviceSequence: 1 }, { ...withStart, deviceSequence: 2 }]]) {
      const before = frozen(mergeAll([first])), result = mergeBundle(before, second)
      expect(result.rejection).toBe('inconsistent'); expect(result.state).toBe(before)
    }
  })

  it('enforces identity, version, JSON, depth and byte/event bounds without partial changes', () => {
    const initial = frozen(emptyServer('server-learner'))
    const events = visit()
    const hundred = Array.from({ length: 100 }, (_, i) => ({ ...events[0], id: `e-${i}`, visitId: `v-${i}`, sequence: i + 1 }))
    expect(mergeBundle(initial, bundle('100', { events: hundred })).rejection).toBeNull()
    expect(mergeBundle(initial, bundle('101', { events: [...hundred, { ...hundred[0], id: 'e-100', sequence: 101 }] })).rejection).toBe('tooLarge')
    const small = bundle('utf8')
    // A structurally valid bundle grown with unique parent ids (missing parents are allowed) to exactly the byte limit.
    const big = (parents: string[]) => bundle('big', { revisions: [{ id: 'r', target: 'code', targetId: '2', parents, content: code() }] })
    const parents: string[] = []
    while (syncLimits.bytes - bundleBytes(big([...parents, 'x'])) > 110) parents.push(`p${parents.length}-`.padEnd(100, 'a'))
    const last = 'z'.repeat(syncLimits.bytes - bundleBytes(big([...parents, ''])))
    const exact = big([...parents, last]), over = big([...parents, `${last}a`])
    expect(bundleBytes(exact)).toBe(syncLimits.bytes)
    expect(bundleBytes(over)).toBe(syncLimits.bytes + 1)
    expect(mergeBundle(initial, exact).rejection).toBeNull()
    const rejected = mergeBundle(initial, over)
    expect(rejected.rejection).toBe('tooLarge'); expect(rejected.state).toBe(initial)
    expect(bundleBytes({ text: '한😀' })).toBe(18)
    const cases: [unknown, string][] = [
      [{ ...small, schemaVersion: 99 }, 'schemaVersion'], [{ ...small, learnerId: 'other' }, 'learner'],
      [{ ...small, generation: 2 }, 'generation'], [{ ...small, deviceSequence: 0 }, 'invalid'],
      [{ ...small, unknown: true }, 'invalid'], [{ ...small, events: [{ ...events[0], learnerId: 'server-learner' }] }, 'invalid'],
      [{ ...small, events: null }, 'invalid'], [{ ...small, snapshots: [{ projectId: 'p', id: 's', content: NaN }] }, 'invalid'],
      [JSON.parse('{"id":"bad"}'), 'schemaVersion'],
    ]
    let deep: unknown = null
    for (let i = 0; i < 40; i++) deep = [deep]
    cases.push([{ ...small, snapshots: [{ projectId: 'p', id: 's', content: deep }] }, 'invalid'])
    for (const [input, reason] of cases) {
      const result = mergeBundle(initial, input)
      expect(result.rejection).toBe(reason)
      expect(result.state).toBe(initial)
    }
  }, 20_000) // 전수 검사: 느린 PC 병렬 부하에서 5초 초과

  it('owns output copies and treats object key order as equal content', () => {
    const b = bundle('a', { snapshots: [{ projectId: 'p', id: 's', content: snapshot('s') }] })
    const initial = frozen(emptyServer('server-learner')), state = mergeAll([b], initial)
    b.snapshots[0].content = ['mutated']
    expect(projectState(state).snapshots[0].content).toEqual(snapshot('s'))
    const result = mergeBundle(state, { ...b, snapshots: [{ projectId: 'p', id: 's', content: snapshot('s') }] })
    expect(result.rejection).toBeNull()
    const view = projectState(state); view.snapshots[0].content = null
    expect(projectState(state).snapshots[0].content).toEqual(snapshot('s'))
  })

  it('has order-independent projections over 120 fixed-seed random permutations', () => {
    const events = visit(), batches = [
      bundle('detail-first', { events: events.slice(0, 4), progress: [progress(true, ['turnLeft'])] }),
      bundle('detail-end', { events: events.slice(4) }, 'device-a', 2),
      bundle('summary', { summaries: [rollup(events)] }, 'device-a', 3),
      bundle('summary-v2', { summaries: [rollup(events, 2)] }, 'device-a', 4),
      bundle('other', { events: visit('origin-device-b'), progress: [progress(false, ['turnRight'])] }, 'device-b'),
      bundle('root', { revisions: [{ id: 'root', target: 'code', targetId: '2', parents: [], content: code() }] }, 'device-a', 5),
      bundle('left', { revisions: [{ id: 'left', target: 'code', targetId: '2', parents: ['root'], content: code('turnLeft') }] }, 'device-a', 6),
      bundle('right', { revisions: [{ id: 'right', target: 'code', targetId: '2', parents: ['root'], content: code('turnRight') }] }, 'device-b', 2),
      bundle('saves', { snapshots: [{ projectId: 'p', id: 's', content: snapshot('s') }], revisions: [{ id: 'name', target: 'name', targetId: 'p', parents: [], content: 'Work' }] }, 'device-b', 3),
      bundle('deleted', { projectDeletions: [{ projectId: 'p' }], missingRanges: [{ fromSequence: 50, throughSequence: 99 }] }, 'device-a', 7),
    ]
    const expected = projectState(mergeAll(batches))
    let seed = 0x84_08
    for (let sample = 0; sample < 120; sample++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const shuffled = [...batches, batches[seed % batches.length]]
      for (let i = shuffled.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const j = seed % (i + 1)
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      expect(projectState(mergeAll(shuffled))).toEqual(expected)
    }
  }, 20_000) // 전수 검사: 느린 PC 병렬 부하에서 5초 초과
})

describe('T84-8 proposed client queue', () => {
  it('retries the identical bundle after receipt loss, then removes only an exact receipt', () => {
    const data = { ...emptyData(), events: visit() }
    const q = frozen(enqueue(emptyQueue('server-learner', 'device-a', 'origin-device-a'), 'a', data))
    data.events.length = 0
    let sent = nextTransmission(q, 0)
    expect(sent.queue.pending[0].attempts).toBe(1)
    expect(nextTransmission(sent.queue, 999).bundle).toBeNull()
    const first = mergeBundle(emptyServer('server-learner'), sent.bundle)
    sent = nextTransmission(sent.queue, 1000)
    expect(canonical(sent.bundle)).toBe(canonical(q.pending[0].bundle))
    const retry = mergeBundle(first.state, sent.bundle)
    expect(projectState(retry.state).metrics.attempts).toBe(1)
    expect(receive(sent.queue, 'a', { receipt: { ...retry.receipt!, generation: 99 }, rejection: null }).pending).toHaveLength(1)
    expect(receive(sent.queue, 'a', retry).pending).toEqual([])
    expect(receive(sent.queue, 'unknown', retry)).toEqual(sent.queue)
    expect(q.pending[0].attempts).toBe(0)
  })

  it('caps retry delay at 60 seconds and retains rejected work without blocking other bundles', () => {
    let q: QueueState = enqueue(emptyQueue('server-learner', 'device-a', 'origin-device-a'), 'a', emptyData())
    let now = 0
    for (let i = 0; i < 12; i++) {
      const result = nextTransmission(q, now)
      q = result.queue
      expect(q.pending[0].retryAt - now).toBe(Math.min(60_000, 1000 * 2 ** i))
      now = q.pending[0].retryAt
    }
    q = receive(q, 'a', { receipt: null, rejection: 'generation' })
    expect(nextTransmission(q, now).bundle).toBeNull()
    q = enqueue(q, 'b', emptyData())
    expect(nextTransmission(q, now).bundle?.id).toBe('b')
    expect(q.pending[0].blocked).toBe('generation')
    expect(q.pending[1].bundle.deviceSequence).toBe(2)
  })

  it('rejects invalid identities, duplicate pending IDs, overlarge payloads and invalid clocks', () => {
    expect(() => emptyQueue('', 'device-a', 'origin-device-a')).toThrow()
    const q = enqueue(emptyQueue('server-learner', 'device-a', 'origin-device-a'), 'a', emptyData())
    expect(() => enqueue(q, 'a', emptyData())).toThrow()
    expect(() => enqueue(q, 'big', { ...emptyData(), snapshots: [{ projectId: 'p', id: 's', content: 'a'.repeat(syncLimits.bytes) }] })).toThrow('tooLarge')
    expect(() => nextTransmission(q, -1)).toThrow()
    expect(() => nextTransmission(q, Infinity)).toThrow()
    expect(receive(q, 'a', { receipt: null, rejection: null })).toEqual(q)
    expect(copy(q)).toEqual(q)
  })
})
