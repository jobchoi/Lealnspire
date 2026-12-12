import { Symbol } from './Symbols'
import { isometric } from './isometric'
import type { Frame, Dir, HintHighlight, Position, Stage } from '../../model/types'
import { boardCells } from '../../controller/BoardPresenter'
import { stageLabel, t } from '../../i18n/I18n'
import type { PreviewStep } from '../../model/preview'
import { SvgGhostBadge } from '../components/ghost'
import { ghostFrom, ghostStyle } from '../components/ghostStyle'
export function VoyageMap({ ghost, world, events, stage, position, direction, bump, failurePosition, hintHighlight, sensors = [], sensorLabel = '' }: { world: 'space' | 'sea'; events?: Frame['events']; sensors?: Position[]; sensorLabel?: string; stage: Stage; position?: Position; direction: Dir; bump: boolean; failurePosition?: Position; hintHighlight?: HintHighlight; ghost?: PreviewStep }) {
 const grid = boardCells(stage, position, hintHighlight), h = stage.grid.length, w = grid.width
  const robotIndex = grid.cells.findIndex(cell => cell.occupied)
  const goalIndex = grid.cells.findIndex(cell => cell.goal)
  const doorLabel = grid.cells.filter(cell => cell.door).map(cell => `${cell.door}: ${t(events?.doors[cell.door!] ? 'events.open' : 'events.closed')}`).join(', ')
  const label = (doorLabel ? doorLabel + ' ' : '') + sensorLabel + ' ' + t('board', { title: stage.id.startsWith('u') ? stageLabel(stage) : t(stage.title), row: Math.floor(robotIndex / grid.width) + 1, column: robotIndex % grid.width + 1, goalRow: Math.floor(goalIndex / grid.width) + 1, goalColumn: goalIndex % grid.width + 1, direction: t(`directions.${direction}`) })
 const point = (x: number, y: number) => isometric(x, y, h)
 const vessel = (dir: Dir) => <><circle r="20" fill="#fff" stroke="#182749" strokeWidth="2"/><g className={world === 'sea' ? 'sail-heading' : undefined} transform={`rotate(${world === 'space' ? { N:18.435,E:71.565,S:198.435,W:251.565 }[dir] : 0})`}><svg x="-16" y="-16" width="32" height="32"><Symbol name={world} /></svg></g><path transform={`rotate(${{N:-26.565,E:26.565,S:153.435,W:206.565}[dir]})`} d="M23-5 33 0 23 5Z" fill="#fff" stroke="#182749" strokeWidth="2"/></>
 const a=point(0,0), b=point(w,0), c=point(w,h), d=point(0,h)
 return <svg className={`board voyage-map${bump ? ' board-bump' : ''}${ghost ? ' board-previewing' : ''}`} role="img" aria-label={label} viewBox={`0 0 ${(w+h)*40+48} ${(w+h)*20+120}`}>
 <path d={`M${a.x} ${a.y-20} ${b.x} ${b.y-20} ${c.x} ${c.y-20} ${d.x} ${d.y-20}Z`} fill={world === 'space' ? '#253c66' : '#69c7cf'}/>
 <path d={`M${d.x} ${d.y-20} ${c.x} ${c.y-20}v28L${d.x} ${d.y+8}Z`} fill="#205267"/>
 <path d={`M${b.x} ${b.y-20} ${c.x} ${c.y-20}v28L${b.x} ${b.y+8}Z`} fill="#163950"/>
 {grid.cells.map((cell,i)=>{const p=point(i%w,Math.floor(i/w));return <g key={cell.key} transform={`translate(${p.x} ${p.y})`}>
 <path d="M0-20 40 0 0 20-40 0Z" fill="none" stroke="#e2edf7" strokeWidth=".8"/>
 {!cell.wall && <path d="M-24 0H24" stroke="#fff" strokeWidth="2" strokeDasharray="4 4"/>}
 {cell.wall && <g className="board-wall"><path d="M-24 6-15-17 7-23 25-5 18 12-9 17Z" fill={world === 'space' ? '#8893ab' : '#617575'} stroke="#172b43" strokeWidth="3"/><path d="M-10-6 0-12 10-3" fill="none" stroke="#d5e0e8" strokeWidth="2"/></g>}
 {cell.hint && <g className="board-hint" data-hint-cell={cell.key}><path d="M0-20 40 0 0 20-40 0Z" fill="#fff7ed" stroke="#542078" strokeWidth="3" vectorEffect="non-scaling-stroke"/><path d="M-30-5-10 15 M-15-12 15 12 M0-20 30 5" fill="none" stroke="#542078" strokeWidth="2" vectorEffect="non-scaling-stroke"/></g>}
 {cell.door && <g className="board-door" data-door={cell.door} data-open={!!events?.doors[cell.door]} role="img" aria-label={`${cell.door}: ${t(events?.doors[cell.door] ? 'events.open' : 'events.closed')}`} transform="translate(-16 -24)"><rect width="32" height="36" rx="3" fill="#fff8df" stroke="#49351a" strokeWidth="2" strokeDasharray={events?.doors[cell.door] ? '4 3' : undefined}/><path d={events?.doors[cell.door] ? 'M8 14V9a8 8 0 0 1 16 0M5 14h22v16H5zM16 20v5' : 'M8 14V9a8 8 0 0 1 16 0v5M5 14h22v16H5zM16 20v5'} fill="none" stroke="#49351a" strokeWidth="3"/></g>}
 {cell.goal && <g className="board-goal"><path d="M-20 5 0-5 20 5 0 15Z" fill="#fff4cb" stroke="#182749" strokeWidth="2"/><path d="M0 5V-30h20l-6 7 6 7H0" fill="#f9ba36" stroke="#182749" strokeWidth="2"/></g>}
 {failurePosition?.x === i % w && failurePosition?.y === Math.floor(i / w) && <g className="board-failure" role="img" aria-label={t('failureCell')}><path d="M0-20 40 0 0 20-40 0Z" fill="#fff7ed" stroke="#9f1239" strokeWidth="3" vectorEffect="non-scaling-stroke"/><circle cx="24" cy="-14" r="12" fill="#fff7ed" stroke="#9f1239" strokeWidth="2" vectorEffect="non-scaling-stroke"/><text x="24" y="-5" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#9f1239">!</text></g>}
 {cell.occupied && <g className="board-robot" data-direction={direction}>{vessel(direction)}</g>}
 {ghost && ghost.pos.x === i % w && ghost.pos.y === Math.floor(i / w) && <g className="board-ghost-layer" aria-hidden="true"><path className="board-ghost-cell" d="M0-20 40 0 0 20-40 0Z"/><g className="board-ghost board-ghost-body" data-ghost={ghost.type} data-bump={ghost.bump || undefined} data-direction={ghost.dir} style={ghostStyle(ghostFrom(ghost, (dx, dy) => [(dx - dy) * 40, (dx + dy) * 20]))}>{vessel(ghost.dir)}</g><SvgGhostBadge ghost={ghost} x={30} y={-14} size={34}/></g>}

 </g>})}{sensors.map((sensor, index) => <g key={index} className="board-sensor" transform={`translate(${point(sensor.x, sensor.y).x} ${point(sensor.x, sensor.y).y})`}><path d="M0-20 40 0 0 20-40 0Z" fill="#fff7ed" stroke="#542078" strokeWidth="3" vectorEffect="non-scaling-stroke"/><path d="M-30-5-10 15 M-15-12 15 12 M0-20 30 5" fill="none" stroke="#542078" strokeWidth="2" vectorEffect="non-scaling-stroke"/></g>)}</svg>
}
