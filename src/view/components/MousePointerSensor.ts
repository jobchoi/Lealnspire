import { PointerSensor } from '@dnd-kit/core'
import type { SensorProps } from '@dnd-kit/core'

// TouchSensor handles touch separately so a short swipe can still scroll natively.
export class MousePointerSensor {
  autoScrollEnabled = true
  static activators = PointerSensor.activators.map(activator => ({
    ...activator,
    handler: (event: Parameters<typeof activator.handler>[0], options: Parameters<typeof activator.handler>[1]) =>
      event.nativeEvent.pointerType === 'mouse' && activator.handler(event, options),
  }))

  constructor({ event, active, options, onPending, onAbort, onStart, onMove, onEnd, onCancel }: SensorProps<{ activationConstraint: { distance: number } }>) {
    const initial = event as PointerEvent
    const owner = (initial.target as Node).ownerDocument!
    const view = owner.defaultView!
    const start = { x: initial.clientX, y: initial.clientY }
    let activated = false
    let clickTimer: ReturnType<typeof setTimeout> | undefined
    const clearClick = () => {
      owner.removeEventListener('click', suppressClick, { capture: true })
      owner.removeEventListener('pointerdown', clearClick, { capture: true })
      clearTimeout(clickTimer)
    }
    const suppressClick = (click: MouseEvent) => {
      click.stopPropagation()
      clearClick()
    }
    const clearSelection = () => owner.getSelection()?.removeAllRanges()
    const prevent = (next: Event) => next.preventDefault()
    const detach = () => {
      owner.removeEventListener('pointermove', move)
      owner.removeEventListener('pointerup', end)
      owner.removeEventListener('pointercancel', cancel)
      owner.removeEventListener('keydown', key)
      owner.removeEventListener('selectionchange', clearSelection)
      view.removeEventListener('resize', cancel)
      view.removeEventListener('visibilitychange', cancel)
      view.removeEventListener('dragstart', prevent)
      view.removeEventListener('contextmenu', prevent)
      // Suppress the click produced by this release, but never a new gesture.
      // dnd-kit's blanket 50ms suppression also swallows a quick Undo/Add click.
      if (activated) {
        owner.addEventListener('pointerdown', clearClick, { capture: true })
        clickTimer = setTimeout(clearClick, 50)
      }
    }
    const move = (next: PointerEvent) => {
      if (next.pointerId !== initial.pointerId) return
      const point = { x: next.clientX, y: next.clientY }
      if (!activated) {
        const offset = { x: point.x - start.x, y: point.y - start.y }
        if (Math.hypot(offset.x, offset.y) <= options.activationConstraint.distance) {
          onPending(active, options.activationConstraint, start, offset)
          return
        }
        activated = true
        owner.addEventListener('click', suppressClick, { capture: true })
        owner.addEventListener('selectionchange', clearSelection)
        clearSelection()
        onStart(start)
        return
      }
      if (next.cancelable) next.preventDefault()
      onMove(point)
    }
    const end = (next: PointerEvent) => {
      if (next.pointerId !== initial.pointerId) return
      detach()
      if (!activated) onAbort(active)
      onEnd()
    }
    const cancel = () => {
      detach()
      if (!activated) onAbort(active)
      onCancel()
    }
    const key = (next: KeyboardEvent) => { if (next.code === 'Escape') cancel() }
    owner.addEventListener('pointermove', move, { passive: false })
    owner.addEventListener('pointerup', end)
    owner.addEventListener('pointercancel', cancel)
    owner.addEventListener('keydown', key)
    view.addEventListener('resize', cancel)
    view.addEventListener('visibilitychange', cancel)
    view.addEventListener('dragstart', prevent)
    view.addEventListener('contextmenu', prevent)
    onPending(active, options.activationConstraint, start)
  }
}
