import { afterEach, expect, test, vi } from 'vitest'
import { MousePointerSensor } from './MousePointerSensor'

function setup() {
  const owner = Object.assign(new EventTarget(), { defaultView: new EventTarget(), getSelection: () => null })
  const pointer = (type: string, x = 0, pointerId = 1) => Object.assign(new Event(type, { cancelable: true }), { clientX: x, clientY: 0, pointerId })
  const initial = pointer('pointerdown')
  Object.defineProperty(initial, 'target', { value: { ownerDocument: owner } })
  const callbacks = { onStart: vi.fn(), onMove: vi.fn(), onEnd: vi.fn(), onCancel: vi.fn(), onAbort: vi.fn(), onPending: vi.fn() }
  new MousePointerSensor({ event: initial, active: 'block', options: { activationConstraint: { distance: 7 } }, ...callbacks } as unknown as ConstructorParameters<typeof MousePointerSensor>[0])
  const send = (type: string, x = 0, id = 1) => owner.dispatchEvent(pointer(type, x, id))
  const click = () => {
    const event = new Event('click')
    const stopped = vi.spyOn(event, 'stopPropagation')
    owner.dispatchEvent(event)
    return stopped
  }
  return { ...callbacks, owner, send, click }
}

afterEach(() => vi.useRealTimers())

test('release click is suppressed once; immediate next click reaches Undo/Add', () => {
  vi.useFakeTimers()
  const sensor = setup()
  sensor.send('pointermove', 8)
  sensor.send('pointermove', 20)
  sensor.send('pointerup', 20)
  expect(sensor.onEnd).toHaveBeenCalledOnce()
  expect(sensor.click()).toHaveBeenCalledOnce()
  sensor.send('pointerdown')
  expect(sensor.click()).not.toHaveBeenCalled()
})

test('new gesture clears suppression even if release produced no click (rejected drop)', () => {
  vi.useFakeTimers()
  const sensor = setup()
  sensor.send('pointermove', 8)
  sensor.send('pointerup', 20)
  sensor.send('pointerdown')
  expect(sensor.click()).not.toHaveBeenCalled()
})

test('distance threshold, pointer identity, pending click and cancel preserve behavior', () => {
  vi.useFakeTimers()
  const sensor = setup()
  sensor.send('pointermove', 7)
  sensor.send('pointermove', 20, 2)
  expect(sensor.onStart).not.toHaveBeenCalled()
  sensor.send('pointerup')
  expect(sensor.onAbort).toHaveBeenCalledWith('block')
  expect(sensor.click()).not.toHaveBeenCalled()
  const cancelled = setup()
  cancelled.send('pointermove', 8)
  cancelled.owner.dispatchEvent(Object.assign(new Event('keydown'), { code: 'Escape' }))
  expect(cancelled.onCancel).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(50)
  expect(cancelled.click()).not.toHaveBeenCalled()
  cancelled.send('pointermove', 20)
  expect(cancelled.onMove).not.toHaveBeenCalled()
})
