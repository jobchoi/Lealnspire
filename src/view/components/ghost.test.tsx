import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { stages } from '../../model/stages'
import { previewStep } from '../../model/preview'
import { selectTheme } from '../theme/themes'
import { Board } from './Board'
import { ghostFrom } from './ghostStyle'

describe('T99 고스트 미리보기', () => {
  it('회전 블록은 같은 칸에서 돌아간 방향의 반투명 로봇과 휜 화살표를 보여 준다', () => {
    const stage = stages[0]
    const ghost = previewStep(stage, 'turnRight')
    const html = renderToString(<Board stage={stage} ghost={ghost} />)
    expect(html).toContain('data-ghost="turnRight"')
    expect(html).toContain('board-ghost-turn')
    expect(ghost.pos).toEqual(ghost.from)
  })
  it('모든 월드에서 고스트를 그리고 실제 로봇은 그대로 둔다', () => {
    for (const world of ['sketchbook', 'space', 'sea', 'handheld'] as const) {
      const stage = stages[0]
      const html = renderToString(<Board theme={selectTheme(world, false, world)} stage={stage} ghost={previewStep(stage, 'turnLeft')} />)
      expect(html, world).toContain('data-ghost="turnLeft"')
      expect(html.match(/class="board-robot"/g)?.length, world).toBe(1)
    }
  })
  it('앞으로는 이전 칸에서 미끄러져 오고, 막히면 부딪히는 표시를 한다', () => {
    const stage = { ...stages[0], grid: ['S#G'], startDir: 'E' as const }
    const bump = previewStep(stage, 'forward')
    expect(renderToString(<Board stage={stage} ghost={bump} />)).toContain('data-bump="true"')
    expect(ghostFrom({ ...bump, bump: false, pos: { x: 1, y: 0 } }, (dx, dy) => [dx * 80, dy * 80])).toBe('translate(-80px, 0px)')
    expect(ghostFrom(previewStep(stage, 'turnLeft'), 'cell')).toBe('rotate(90deg)')
  })
  it('고스트가 없으면 아무것도 그리지 않는다', () => {
    expect(renderToString(<Board stage={stages[0]} />)).not.toContain('board-ghost')
  })
})
