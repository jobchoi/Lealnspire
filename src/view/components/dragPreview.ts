import type { InsertionTarget } from '../../model/program'

// Move only the artwork: collision detection continues to follow the finger.
// Phones: a full preview height keeps its bottom at least 32px above the touch point,
// even when the finger initially presses the very top of a tall palette tile (T95).
// Tablets (T98, iPad feedback): that lift sent the block far above the finger and off the
// top of the screen, so wide screens only nudge it up a little and keep it with the finger.
export function dragPreviewTransform(event: Pick<Event, 'type'>, wide = false): string | undefined {
  if (event.type !== 'touchstart') return undefined
  return wide ? 'translateY(-35%)' : 'translateY(calc(-100% - 32px))'
}

export function matchesGap(drop: { target: InsertionTarget; index: number }, target: InsertionTarget, index: number) {
  return drop.index === index && drop.target.functionId === target.functionId &&
    drop.target.parentId === target.parentId && !!drop.target.alternative === !!target.alternative
}

type Point = { x: number; y: number }
export function holdDestination(anchor: Point, pointer: Point, onGap: boolean) {
  return onGap || Math.hypot(pointer.x - anchor.x, pointer.y - anchor.y) < 9
}
