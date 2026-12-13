import { expect, Game, test } from './helpers'
import { mazeStages, unit6Stages } from '../src/model/stages'

/** ALG1: 홈 '알고리즘 퍼즐' → 한붓그리기(손으로) 6개, 벽 따라가기 미로 3개(6단원 뒤) */
const shot = (name: string) => `e2e-results/screens/ALG1-${name}-${test.info().project.name}.png`
async function point(page: import('@playwright/test').Page, n: number) { return page.getByRole('button', { name: new RegExp(`^점 ${n}( |$)`) }) }

test('처음 온 아이: 한붓그리기 네모를 손으로 그리고, 지붕 있는 집에서 막혔다가 다시 해서 성공한다 @smoke', async ({ page }) => {
  const g = new Game(page)
  await g.fresh()
  await g.press(g.button('알고리즘 퍼즐'))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('알고리즘 퍼즐')
  await expect(page.getByRole('button', { name: /미로 탈출|오른손을 벽에/ }).first()).toBeDisabled()
  await expect(page.getByText('6단원(논리)을 마치면 열려요.')).toBeVisible()
  await g.noHorizontalScroll()
  await page.screenshot({ path: shot('list'), fullPage: true })
  await g.press(page.getByRole('button', { name: '1. 네모' }))
  await expect(page.getByRole('status')).toHaveText('시작할 점을 눌러요.')
  for (const n of [1, 2, 3, 4]) await g.press(await point(page, n))
  await expect(page.getByRole('status')).toContainText('남은 선 1개')
  for (const n of [1]) await g.press(await point(page, n))
  await expect(page.getByRole('status')).toHaveText('다 그렸어요! 모든 선을 한 번씩 지났어요.')
  await expect(page.locator('.euler-learned')).toContainText('어느 점에서 시작해도')
  await page.screenshot({ path: shot('square-done'), fullPage: true })
  await g.press(g.button('다음 그림'))
  await expect(page.getByRole('heading', { level: 1 })).toContainText('나비')
  await g.press(g.button('알고리즘 퍼즐'))
  await g.press(page.getByRole('button', { name: '3. 지붕 있는 집' }))
  for (const n of [5, 4, 2, 1, 3, 5]) await g.press(await point(page, n))
  await expect(page.getByRole('status')).toContainText('막혔어요! 아직 안 그린 선이 3개 남았어요.')
  await page.screenshot({ path: shot('house-stuck'), fullPage: true })
  await g.press(g.button('처음부터'))
  await g.press(g.button('선 개수 보기'))
  await expect(await point(page, 1)).toHaveAccessibleName(/선 3개/)
  for (const n of [1, 2, 3, 4, 1, 3, 5, 4, 2]) await g.press(await point(page, n))
  await expect(page.getByRole('status')).toHaveText('다 그렸어요! 모든 선을 한 번씩 지났어요.')
  await expect(page.locator('.euler-learned')).toContainText('홀수')
  await page.screenshot({ path: shot('house-done'), fullPage: true })
})

test('불가능한 봉투는 "한붓에 못 그려요"로 풀고, 그릴 수 있는 그림에서 누르면 다시 생각해 보게 한다', async ({ page }) => {
  const g = new Game(page)
  await g.fresh()
  await g.press(g.button('알고리즘 퍼즐'))
  await g.press(page.getByRole('button', { name: '2. 나비' }))
  await g.press(g.button('한붓에 못 그려요'))
  await expect(page.getByRole('status')).toHaveText('아직 방법이 있어요. 다른 점에서 시작해 볼까요?')
  await g.press(g.button('알고리즘 퍼즐'))
  await g.press(page.getByRole('button', { name: '4. 봉투' }))
  await g.press(g.button('한붓에 못 그려요'))
  await expect(page.getByRole('status')).toHaveText('맞아요! 이 그림은 한붓에 그릴 수 없어요.')
  await expect(page.locator('.euler-learned')).toContainText('홀수 점이 4개')
  await page.screenshot({ path: shot('envelope'), fullPage: true })
  await g.press(g.button('다음 그림'))
  await expect(page.getByRole('heading', { level: 1 })).toContainText('점 세기')
  await expect(page.locator('.euler-degree')).toHaveCount(6)
  await g.press(g.button('알고리즘 퍼즐'))
  await expect(page.locator('.algorithms-card .completion-stamp')).toHaveCount(1)
})

test('손가락으로 쓸어서 선을 이어 그린다(아이패드)', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', '터치 기기만')
  const g = new Game(page)
  await g.fresh()
  await g.press(g.button('알고리즘 퍼즐'))
  await g.press(page.getByRole('button', { name: '1. 네모' }))
  const centre = async (n: number) => { const b = (await (await point(page, n)).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
  const pts = [await centre(1), await centre(2), await centre(3)]
  const svg = page.locator('.euler-board svg')
  await svg.dispatchEvent('pointerdown', { clientX: pts[0].x, clientY: pts[0].y, pointerId: 1, isPrimary: true, bubbles: true })
  for (const [a, b] of [[pts[0], pts[1]], [pts[1], pts[2]]]) for (let i = 1; i <= 6; i++) {
    await svg.dispatchEvent('pointermove', { clientX: a.x + (b.x - a.x) * i / 6, clientY: a.y + (b.y - a.y) * i / 6, pointerId: 1, isPrimary: true, bubbles: true })
  }
  await svg.dispatchEvent('pointerup', { pointerId: 1, bubbles: true })
  await expect(page.locator('.euler-edge--drawn')).toHaveCount(2)
  await expect(page.getByRole('status')).toContainText('남은 선 2개')
})

test('6단원을 마치면 미로가 열리고, 미리 놓인 코드는 실패, 오른손 규칙으로 두 미로를 통과한다', async ({ page }) => {
  test.setTimeout(90_000)
  const g = new Game(page)
  await g.fresh()
  await page.evaluate(() => localStorage.setItem('lealnspire.progress.v2', JSON.stringify({ version: 2, stages: { 'u6-4': { completed: true, bestStars: 3, lastProgram: { main: [], functions: [] } } } })))
  await page.reload()
  await g.press(g.button('알고리즘 퍼즐'))
  await expect(page.getByText('6단원(논리)을 마치면 열려요.')).toHaveCount(0)
  await g.press(page.locator('.algorithms-card', { hasText: '오른손을 벽에 대요' }))
  await expect(g.runButton).toBeVisible()
  await page.screenshot({ path: shot('maze1'), fullPage: true })
  await g.speed('빠르게')
  expect(await g.runToEnd()).not.toContain('성공')
  await page.evaluate(program => {
    const progress = JSON.parse(localStorage.getItem('lealnspire.progress.v2')!)
    progress.stages['m-1'] = { completed: false, bestStars: 0, lastProgram: { main: program, functions: [] } }
    localStorage.setItem('lealnspire.progress.v2', JSON.stringify(progress))
  }, mazeStages[0].solution)
  await page.reload()
  await g.press(g.button('알고리즘 퍼즐'))
  await g.press(page.locator('.algorithms-card', { hasText: '오른손을 벽에 대요' }))
  await g.speed('빠르게')
  expect(await g.runToEnd()).toContain('성공')
  await page.screenshot({ path: shot('maze1-success'), fullPage: true })
  expect(unit6Stages.at(-1)!.id).toBe('u6-4')
})
