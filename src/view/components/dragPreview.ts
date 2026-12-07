// Move only the artwork: collision detection continues to follow the finger.
// A full preview height keeps its bottom at least 32px above the touch point,
// even when the finger initially presses the very top of a tall palette tile.
export function dragPreviewTransform(event: Pick<Event, 'type'>): string | undefined {
  return event.type === 'touchstart' ? 'translateY(calc(-100% - 32px))' : undefined
}
