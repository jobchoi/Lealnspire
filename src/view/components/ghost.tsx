import type { PreviewStep } from '../../model/preview'

// T99: curved "turn in place" arrow (drawn, not a font glyph, so every world font shows it).
const turnPath = (right: boolean) => right ? 'M12 4A8 8 0 1 1 4 12M1 15 4 12 7 15' : 'M12 4A8 8 0 1 0 20 12M17 15 20 12 23 15'
function TurnArrow({ right }: { right: boolean }) {
  return <><path d={turnPath(right)} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d={turnPath(right)} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></>
}
export function GhostBadge({ ghost }: { ghost: PreviewStep }) {
  return ghost.type === 'forward' ? null : <svg className="board-ghost-turn" viewBox="-1 0 26 24"><TurnArrow right={ghost.type === 'turnRight'}/></svg>
}
export function SvgGhostBadge({ ghost, x, y, size }: { ghost: PreviewStep; x: number; y: number; size: number }) {
  return ghost.type === 'forward' ? null : <g className="board-ghost-turn" transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}><TurnArrow right={ghost.type === 'turnRight'}/></g>
}
