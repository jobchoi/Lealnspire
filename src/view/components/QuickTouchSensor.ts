import { TouchSensor } from '@dnd-kit/core'
import type { SensorProps } from '@dnd-kit/core'

type Internals = { detach: () => void; documentListeners: { removeAll: () => void } }

// Touch drag that starts as soon as the finger moves (no long press), for children on iPad.
// - A gesture that starts on a block never scrolls: every touchmove is cancelled from the first one,
//   so the browser cannot start a scroll (or a fling that eats the next tap) before the drag activates.
//   This is done in JS instead of `touch-action: none`, which makes Chrome send uncancelable moves.
// - dnd-kit swallows clicks for 50ms after a drop; a new touch ends that early (same rule as MousePointerSensor).
export class QuickTouchSensor extends TouchSensor {
  constructor(props: SensorProps<ConstructorParameters<typeof TouchSensor>[0]['options']>) {
    super(props)
    const self = this as unknown as Internals
    const owner = (props.event.target as Node).ownerDocument ?? document
    const hold = (event: TouchEvent) => { if (event.cancelable) event.preventDefault() }
    owner.addEventListener('touchmove', hold, { capture: true, passive: false })
    const detach = self.detach.bind(this)
    self.detach = () => {
      detach()
      owner.removeEventListener('touchmove', hold, { capture: true })
      const release = () => {
        owner.removeEventListener('touchstart', release, { capture: true })
        self.documentListeners.removeAll()
      }
      owner.addEventListener('touchstart', release, { capture: true })
      setTimeout(() => owner.removeEventListener('touchstart', release, { capture: true }), 60)
    }
  }
}
