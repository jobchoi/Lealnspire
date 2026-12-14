import { DndContext, DragOverlay, KeyboardSensor, pointerWithin, useDndContext, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import type { CollisionDetection, DragEndEvent, KeyboardCoordinateGetter } from '@dnd-kit/core'
import { cloneElement, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react'
import type { EditorController } from '../../controller/EditorController'
import type { InsertionTarget } from '../../model/program'
import type { BlockType } from '../../model/types'
import { t } from '../../i18n/I18n'
import { dragPreviewTransform, matchesGap, holdDestination } from './dragPreview'
import { MousePointerSensor } from './MousePointerSensor'
import { QuickTouchSensor } from './QuickTouchSensor'

type Source = ({ id: string } | { type: BlockType; fn?: string }) & { label: string; content: ReactNode; className?: string }
type Destination = { target: InsertionTarget; index: number; label: string; area?: boolean } | { trash: true }
type Button = ReactElement<ComponentPropsWithRef<'button'>>
type Div = ReactElement<ComponentPropsWithRef<'div'>>

const DropValidation = createContext<(item: Source, drop: Destination) => boolean>(() => false)

type Placement = Exclude<Destination, { trash: true }>
const Preview = createContext<{ drop: Placement; icon: ReactNode } | undefined>(undefined)

export function DropGap({ target, index, list = false }: { target: InsertionTarget; index: number; list?: boolean }) {
  const preview = useContext(Preview)
  if (!preview || !matchesGap(preview.drop, target, index)) return null
  const Tag = list ? 'li' : 'span'
  return <Tag className="drop-gap" data-index={index} aria-hidden="true">
    <span>{preview.icon ?? '+'}</span>
  </Tag>
}

function GapPreview({ children }: { children: ReactNode }) {
  const { active, over, measureDroppableContainers } = useDndContext()
  const canDrop = useContext(DropValidation)
  const item = active?.data.current?.source as Source | undefined
  const drop = over?.data.current?.destination as Destination | undefined
  const id = item && drop && !('trash' in drop) && canDrop(item, drop) ? over?.id : undefined
  const [settled, setSettled] = useState<string | number>()
  useEffect(() => {
    const timer = setTimeout(() => setSettled(id), 90)
    return () => clearTimeout(timer)
  }, [id])
  const visible = id !== undefined && id === settled
  const previous = useRef(new Map<HTMLElement, DOMRect>())
  const activeId = active?.id
  useLayoutEffect(() => {
    const before = previous.current
    const after = new Map<HTMLElement, DOMRect>()
    if (activeId !== undefined) {
      document.querySelectorAll<HTMLElement>('.editor .workspace [data-block-id]').forEach(tile => {
        after.set(tile, tile.getBoundingClientRect())
      })
      measureDroppableContainers([])
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        after.forEach((rect, tile) => {
          const old = before.get(tile)
          if (!old || old.left === rect.left && old.top === rect.top) return
          tile.animate([{ transform: 'translate(' + (old.left - rect.left) + 'px,' + (old.top - rect.top) + 'px)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' })
        })
      }
    }
    previous.current = after
  }, [activeId, visible, measureDroppableContainers])
  const value = visible && item && drop && !('trash' in drop) ? { drop, icon: item.content } : undefined
  return <Preview.Provider value={value}>{children}</Preview.Provider>
}

function useDropHighlight(isOver: boolean, destination: Destination) {
  const canDrop = useContext(DropValidation)
  const { active } = useDndContext()
  const source = active?.data.current?.source as Source | undefined
  return isOver && !!source && canDrop(source, destination)
}

const dropLabel = (drop: Destination) => 'trash' in drop ? t('drag.trash') : drop.label

function WorkspaceAutoScroll() {
  const { measureDroppableContainers } = useDndContext()
  useEffect(() => {
    let frame = 0
    let pointer: { x: number; y: number } | undefined
    const scroll = () => {
      frame = 0
      if (!pointer) return
      const workspace = document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>('.editor .workspace')
      if (!workspace) return
      const rect = workspace.getBoundingClientRect()
      const toolbar = workspace.parentElement?.querySelector('.tile-toolbar')?.getBoundingClientRect()
      const top = Math.max(0, rect.top, toolbar?.bottom ?? 0)
      const bottom = Math.min(window.innerHeight, rect.bottom)
      const edge = Math.min(28, (bottom - top) / 3)
      if (edge <= 0) return
      const distance = pointer.y < top + edge ? pointer.y - top - edge
        : pointer.y > bottom - edge ? pointer.y - bottom + edge : 0
      if (!distance) return
      const previous = workspace.scrollTop
      workspace.scrollTop += Math.sign(distance) * Math.min(12, Math.ceil(Math.abs(distance) / 3))
      if (workspace.scrollTop !== previous) {
        measureDroppableContainers([])
        frame = requestAnimationFrame(scroll)
      }
    }
    const track = (event: PointerEvent | TouchEvent) => {
      const point = 'touches' in event ? event.touches[0] : event
      if (!point) return
      pointer = { x: point.clientX, y: point.clientY }
      if (!frame) frame = requestAnimationFrame(scroll)
    }
    document.addEventListener('pointermove', track, { passive: true })
    document.addEventListener('touchmove', track, { passive: true })
    return () => {
      document.removeEventListener('pointermove', track)
      document.removeEventListener('touchmove', track)
      cancelAnimationFrame(frame)
    }
  }, [measureDroppableContainers])
  return null
}

export function EditorDrag({ controller, children }: { controller: EditorController; children: ReactNode }) {
  const [source, setSource] = useState<Source>()
  const [previewTransform, setPreviewTransform] = useState<string>()
  const completedPlace = useRef<string | undefined>(undefined)
  const keyboardDrop = useRef<string | number | undefined>(undefined)
  const canDrop = (item: Source, drop: Destination) => {
    if (controller.locked) return false
    if ('trash' in drop) return 'id' in item
    return 'id' in item ? controller.canMoveTo(item.id, drop.target, drop.index)
      : controller.canAddAt(item.type, drop.target, drop.index, item.fn)
  }
  const coordinates: KeyboardCoordinateGetter = (event, { context }) => {
    const delta = event.code === 'ArrowDown' || event.code === 'ArrowRight' ? 1
      : event.code === 'ArrowUp' || event.code === 'ArrowLeft' ? -1 : 0
    const item = context.active?.data.current?.source as Source | undefined
    if (!delta || !item) return
    event.preventDefault()
    const candidates = context.droppableContainers.getEnabled().filter(container => {
      const drop = container.data.current?.destination as Destination | undefined
      const rect = context.droppableRects.get(container.id)
      return drop && rect && rect.width > 0 && rect.height > 0 && canDrop(item, drop)
    }).sort((a, b) => {
      const first = a.node.current, second = b.node.current
      return first && second && first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1
    })
    if (!candidates.length) return
    const current = candidates.findIndex(candidate => candidate.id === keyboardDrop.current)
    const next = candidates[current < 0 ? (delta > 0 ? 0 : candidates.length - 1)
      : (current + delta + candidates.length) % candidates.length]
    const node = next.node.current
    if (!node) return
    node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    const rect = node.getBoundingClientRect()
    const sourceRect = context.collisionRect
    keyboardDrop.current = next.id
    return { x: rect.left + (rect.width - (sourceRect?.width ?? 0)) / 2, y: rect.top + (rect.height - (sourceRect?.height ?? 0)) / 2 }
  }
  const anchor = useRef<{ id: string | number; x: number; y: number; scroll: number } | undefined>(undefined)
  const initialRects = useRef<Parameters<CollisionDetection>[0]['droppableRects'] | undefined>(undefined)
  const collision: CollisionDetection = args => {
    if (!args.active.data.current?.source) return []
    const pointer = args.pointerCoordinates
    const hitElement = pointer && document.elementFromPoint(pointer.x, pointer.y)
    const workspace = hitElement?.closest('.workspace')
    const scroll = workspace?.scrollTop ?? 0
    const last = anchor.current
    const onGap = !!hitElement?.closest('.drop-gap')
    if (pointer && last && workspace && last.scroll === scroll &&
      holdDestination(last, pointer, onGap)) return [{ id: last.id }]
    // Keep dnd-kit's Rect objects. Their edge getters track ancestor scroll
    // offsets, while remeasuring the DOM would include the gap and animation.
    if (pointer && !initialRects.current && args.droppableRects.size) {
      initialRects.current = new Map(args.droppableRects)
    }
    const droppableRects = initialRects.current ?? args.droppableRects
    const hits = pointer ? pointerWithin({ ...args, droppableRects }).filter(({ id }) => {
      const node = args.droppableContainers.find(container => container.id === id)?.node.current
      // The original slot may now be covered by a different tile.
      if (node?.closest('.workspace')) {
        const rect = droppableRects.get(id)
        return workspace === node.closest('.workspace') && rect && rect.width > 0 && rect.height > 0
      }
      const surface = node?.classList.contains('drop-slot') ? node.parentElement : node
      return surface?.contains(hitElement)
    }) : keyboardDrop.current === undefined ? [] : [{ id: keyboardDrop.current }]
    const destination = (id: string | number) => args.droppableContainers.find(container => container.id === id)?.data.current?.destination as Destination | undefined
    // Prefer tile and body slots over areas; among areas (workspace, repeat frames) the innermost wins.
    const size = (id: string | number) => { const rect = droppableRects.get(id); return rect ? rect.width * rect.height : Infinity }
    const hit = hits.find(hit => {
      const drop = destination(hit.id)
      return drop && ('trash' in drop || !drop.area)
    }) ?? [...hits].sort((a, b) => size(a.id) - size(b.id))[0]
    if (!hit || !pointer || !workspace) anchor.current = undefined
    else anchor.current = { id: hit.id, ...pointer, scroll }
    return hit ? [hit] : []
  }

  const sensors = useSensors(
    useSensor(MousePointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(QuickTouchSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: coordinates, keyboardCodes: { start: ['Space'], end: ['Space', 'Enter'], cancel: ['Escape', 'Tab'] }, scrollBehavior: 'auto' }),
  )
  const clear = () => { initialRects.current = undefined; anchor.current = undefined; setSource(undefined); setPreviewTransform(undefined); keyboardDrop.current = undefined }
  const finish = ({ active, over, activatorEvent }: DragEndEvent) => {
    const item = active.data.current?.source as Source | undefined
    const drop = over?.data.current?.destination as Destination | undefined
    completedPlace.current = undefined
    if (item && drop && canDrop(item, drop)) {
      completedPlace.current = dropLabel(drop)
      if ('trash' in drop) {
        if ('id' in item) controller.removeById(item.id)
      } else if ('id' in item) controller.moveTo(item.id, drop.target, drop.index)
      else controller.addAt(item.type, drop.target, drop.index, item.fn)
      if (activatorEvent.type === 'keydown' && 'id' in item) {
        const editor = (activatorEvent.target as HTMLElement).closest('.editor')
        requestAnimationFrame(() => {
          const tile = Array.from(editor?.querySelectorAll<HTMLButtonElement>('[data-block-id]') ?? []).find(node => node.dataset.blockId === item.id)
          ;(tile ?? editor?.querySelector<HTMLButtonElement>('.palette button:enabled'))?.focus()
        })
      }
    }
    clear()
  }
  const announcement = (active: DragEndEvent['active'], over: DragEndEvent['over']) => {
    const item = active.data.current?.source as Source | undefined
    const drop = over?.data.current?.destination as Destination | undefined
    if (!item || !drop || !canDrop(item, drop)) return t('drag.noPlace')
    return t('drag.over', { place: dropLabel(drop) })
  }
  return <DropValidation.Provider value={canDrop}><DndContext sensors={sensors} collisionDetection={collision} onDragStart={({ active, activatorEvent }) => {
    // iPad Safari: a text selection left from the long press can cancel the touch mid-drag
    if (activatorEvent.type === 'touchstart') document.getSelection()?.removeAllRanges()
    setSource(active.data.current?.source)
    setPreviewTransform(dragPreviewTransform(activatorEvent, window.matchMedia('(min-width: 701px)').matches))
  }}
    autoScroll={false} onDragEnd={finish} onDragCancel={clear} accessibility={{
      screenReaderInstructions: { draggable: t('drag.instructions') },
      announcements: {
        onDragStart: ({ active }) => t('drag.start', { name: active.data.current?.source?.label ?? '' }),
        onDragOver: ({ active, over }) => announcement(active, over),
        onDragEnd: () => completedPlace.current ? t('drag.end', { place: completedPlace.current }) : t('drag.cancel'),
        onDragCancel: () => t('drag.cancel'),
      },
    }}>
    <GapPreview>{children}</GapPreview>
    {source && <WorkspaceAutoScroll />}
    <DragOverlay dropAnimation={null} style={{ pointerEvents: 'none' }}>{source && <div aria-hidden="true" style={{ transform: previewTransform }} className={`drag-preview ${source.className ?? ''}`}>{source.content}</div>}</DragOverlay>
  </DndContext></DropValidation.Provider>
}


export function DragTile({ children, item, slots }: { children: Button; slots?: ReactNode; item: { id: string } | { type: BlockType; fn?: string } }) {
  const id = 'id' in item ? `tile:${item.id}` : `palette:${item.fn ?? item.type}`
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id, disabled: children.props.disabled,
    data: { source: { ...item, label: children.props['aria-label'], className: children.props.className, content: children.props.children } },
  })
  return cloneElement(children, {
    ...listeners,
    ref: setNodeRef,
    'aria-describedby': children.props.disabled ? undefined : attributes['aria-describedby'],
    'data-dragging': isDragging || undefined,
    onKeyDown: event => {
      if (event.shiftKey && event.code === 'Space') listeners?.onKeyDown(event)
    },
  } as ComponentPropsWithRef<'button'>, children.props.children, slots)
}

export function DropArea({ children, id, destination, disabled }: { children: Button | Div; id: string; destination: Destination; disabled: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled, data: { destination } })
  const highlighted = useDropHighlight(isOver, destination)
  return cloneElement(children as Div, { ref: setNodeRef, 'data-drop-over': highlighted || undefined } as ComponentPropsWithRef<'div'>)
}

export function DropSlot({ id, destination, position }: { id: string; destination: Destination; position: 'before' | 'after' | 'inside' | 'frame-after' }) {
  const { setNodeRef, isOver } = useDroppable({ id, data: { destination } })
  const highlighted = useDropHighlight(isOver, destination)
  return <span ref={setNodeRef} aria-hidden="true" className={`drop-slot drop-${position}`} data-drop-over={highlighted || undefined} />
}
