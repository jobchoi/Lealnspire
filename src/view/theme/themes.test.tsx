import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { selectTheme, themes, worlds } from './themes'
import { ConceptDefs } from './Symbols'
import { defaultTheme } from './defaultTheme'
import { defaultBlockIcons, iconRegistry } from './iconRegistry'
import { isometric } from './isometric'
import { Editor } from '../components/Editor'
import { Board } from '../components/Board'
import { stages } from '../../model/stages'

it.each([
  ['forward', 'tabler-robot'],
  ['turnLeft', 'lucide-rotate-ccw'],
  ['turnRight', 'lucide-rotate-cw'],
  ['repeat', 'lucide-repeat-2'],
] as const)('renders the registered default artwork for %s', (block, id) => {
  expect(defaultBlockIcons[block]).toBe(id)
  const icon = iconRegistry[id]
  const html = renderToString(defaultTheme.blockSymbol(block))
  expect(html).toContain('viewBox="0 0 24 24"')
  expect(html).toContain('stroke-width="2"')
  expect(html.match(/<path /g)).toHaveLength(icon.paths.length)
  for (const path of icon.paths) expect(html).toContain(`d="${path}"`)
})

it('records the source of every registered icon', () => {
  for (const [id, icon] of Object.entries(iconRegistry)) {
    expect(icon.id).toBe(id)
    expect(icon.source.package).toBeTruthy()
    expect(icon.source.name).toBeTruthy()
    expect(icon.source.version).toBeTruthy()
    expect(['MIT', 'ISC']).toContain(icon.source.license)
  }
})

describe('world presentation', () => {
  it('uses the assigned world and permits overrides only after completion', () => {
    for (const stage of stages) {
      expect(selectTheme(stage.world, false, 'handheld')).toBe(themes[stage.world])
      for (const world of worlds) expect(selectTheme(stage.world, true, world)).toBe(themes[world])
    }
  })
  it('projects grid neighbors onto opposite island diagonals', () => {
    expect(isometric(0, 0, 3)).toEqual({ x: 144, y: 65 })
    expect(isometric(1, 0, 3)).toEqual({ x: 184, y: 85 })
    expect(isometric(0, 1, 3)).toEqual({ x: 104, y: 85 })
  })
  for (const world of worlds) it(`${world} preserves editing names and repeat labels`, () => {
    const theme = themes[world]
    const html = renderToString(<Editor theme={theme} program={[{ id: 'r', type: 'repeat', count: 3, body: [{ id: 'f', type: 'forward' }] }]} onChange={() => {}} />)
    for (const label of ['앞으로', '제자리에서 왼쪽 보기', '제자리에서 오른쪽 보기', 'N번 반복', '1번 반복 3번', '1.1번 앞으로']) expect(html).toContain(`aria-label="${label}"`)
    expect(html).toContain(theme.repeat(3))
    expect(html).toContain('<svg')
    const board = renderToString(<Board theme={theme} stage={stages[1]} />)
    expect(board).toContain('board-wall')
    expect(board).toContain('board-goal')
    expect(board).toContain('board-robot')
  })
})

it.each([
  ['forward', 'tabler-robot', '#236bb3'],
  ['turnLeft', 'lucide-rotate-ccw', '#287a36'],
  ['turnRight', 'lucide-rotate-cw', '#287a36'],
  ['repeat', 'lucide-repeat-2', '#b44320'],
] as const)('renders the registered %s artwork with each world style', (block, id, sketchbookStroke) => {
  for (const world of worlds) {
    const html = renderToString(themes[world].blockSymbol(block))
    const { paths } = iconRegistry[block === 'forward' && (world === 'space' || world === 'sea') ? world === 'space' ? 'tabler-rocket' : 'tabler-sailboat' : id]
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('fill="none"')
    expect(html).toContain('aria-hidden="true"')
    expect(html.match(/<path /g)).toHaveLength(paths.length)
    for (const path of paths) expect(html).toContain(`d="${path}"`)
    expect(html).toContain(`stroke="${world === 'sketchbook' ? sketchbookStroke : 'currentColor'}"`)
    expect(html).toContain(`stroke-width="${2}"`)
    expect(html).toContain(`stroke-linecap="${world === 'handheld' ? 'square' : 'round'}"`)
    expect(html).toContain(`stroke-linejoin="${world === 'handheld' ? 'miter' : 'round'}"`)
    expect(html).not.toContain('filter=')
    expect(html).not.toContain('shape-rendering=')
  }
})

it('retains the original crayon filter', () => {
  const html = renderToString(<ConceptDefs />)
  expect(html).toContain('id="sketchbook-rough"')
  expect(html).toContain('baseFrequency=".04"')
  expect(html).toContain('scale="3"')
})
it('draws exactly one island tile per stage cell and reserves margins around the entire map', () => {
  for (const stage of stages) {
    const html = renderToString(<Board stage={stage} theme={themes.space} />)
    expect(html.match(/M0-20 40 0 0 20-40 0Z/g)).toHaveLength(stage.grid.length * stage.grid[0].length)
    expect(html).toContain(`viewBox="0 0 ${(stage.grid.length + stage.grid[0].length)*40+48} ${(stage.grid.length + stage.grid[0].length)*20+120}"`)
    for (let y = 0; y < stage.grid.length; y++) {
      for (let x = 0; x < stage.grid[0].length; x++) {
        const point = isometric(x, y, stage.grid.length)
        expect(html).toContain(`transform="translate(${point.x} ${point.y})"`)
      }
    }
    expect(html).not.toContain('foreignObject')
  }
})
it('T98: sketchbook and handheld boards draw the robot without foreignObject (WebKit ignores the cell translate)', () => {
  for (const world of ['sketchbook', 'handheld'] as const) {
    const html = renderToString(<Board stage={stages[0]} theme={themes[world]} />)
    expect(html).not.toContain('foreignObject')
    expect(html).toMatch(/class="board-robot"><g transform="rotate\(\d+ /)
  }
})
it('renders LCD brick and scanline patterns and the original pixel flag', () => {
  const html = renderToString(<Board stage={stages[6]} theme={themes.handheld} />)
  expect(html).toContain('id="pixel-wall"')
  expect(html).toContain('fill="url(#lcd-scan)"')
  expect(html).toContain('M6 3h1v11H6zM7 3h6v1h-1v1h1v1H7z')
})

it('keeps every enclosing repeat ribbon on nested tiles', () => {
  const html = renderToString(<Editor theme={themes.space} program={[{ id:'outer', type:'repeat', count:2, body:[{ id:'f', type:'forward' }, { id:'inner', type:'repeat', count:3, body:[{ id:'l', type:'turnLeft' }] }, { id:'r', type:'turnRight' }] }]} onChange={() => {}} />)
  expect(html.match(/data-ribbon-depth="1"/g)).toHaveLength(5)
  expect(html.match(/data-ribbon-depth="2"/g)).toHaveLength(2)
})

it('falls back safely for legacy train world values', () => {
  for (const completed of [false, true]) {
    expect(selectTheme('train', completed)).toBe(themes.sketchbook)
    expect(selectTheme('space', completed, 'train')).toBe(themes.space)
    expect(selectTheme('sea', completed, 'train')).toBe(themes.sea)
    expect(selectTheme('train', completed, 'train')).toBe(themes.sketchbook)
  }
})
