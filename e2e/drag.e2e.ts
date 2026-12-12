import type { Locator, Page } from '@playwright/test'
import { expect, fontsReady, Game, test } from './helpers'

async function drag(page: Page, from: Locator, to: Locator, touch: boolean, fraction = .5, outcome: 'drop' | 'reject' | 'disabled' = 'drop') {
  await fontsReady(page)
  await from.scrollIntoViewIfNeeded()
  await to.scrollIntoViewIfNeeded()
  const source = (await from.boundingBox())!
  const target = (await to.boundingBox())!
  const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
  const end = { x: target.x + target.width * fraction, y: target.y + target.height / 2 }
  const checkPreview = async () => {
    if (outcome === 'drop') await expect(page.locator('[data-drop-over]')).toBeVisible()
    else await expect(page.locator('[data-drop-over]')).toHaveCount(0)
  }
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    try {
      await send('touchStart', [start])
      // T98: 누르고 기다리지 않고 바로 끈다 — 손가락이 조금 움직이면 끌기가 시작된다
      const len = Math.hypot(end.x - start.x, end.y - start.y) || 1
      for (const d of [10, 20]) await send('touchMove', [{ x: start.x + (end.x - start.x) / len * d, y: start.y + (end.y - start.y) / len * d }])
      if (outcome !== 'disabled') await expect(page.locator('.drag-preview')).toBeVisible()
      for (let i = 1; i <= 10; i++) await send('touchMove', [{ x: start.x + (end.x - start.x) * i / 10, y: start.y + (end.y - start.y) * i / 10 }])
      await checkPreview()
      await send('touchEnd', [])
    } finally {
      await cdp.detach()
    }
  } else {
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 12 })
    await checkPreview()
    await page.mouse.up()
  }
}

test.describe('블록 끌어 놓기 @layout', () => {
  test('@smoke 빈 반복에 추가, 안팎 이동, 삭제 및 되돌리기', async ({ page, hasTouch }) => {
    const game = new Game(page)
    await game.fresh()
    await game.start()
    await game.add('N')
    const empty = game.button('여기에 넣기')
    await expect(empty).toBeVisible()
    const bounds = (await empty.boundingBox())!
    expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(48)
    await drag(page, game.palette('F'), empty, hasTouch)
    await expect(game.tile('1.1')).toHaveAccessibleName(/앞으로/)
    await game.press(game.button('되돌리기'))
    await expect(empty).toBeVisible()
    await game.press(empty)
    await game.add('L')
    await expect(game.tile('1.1')).toHaveAccessibleName(/왼쪽/)
    await game.press(game.action(/넣기 해제$|선택 해제$/))
    await game.add('R')
    await drag(page, game.tile('2'), game.tile('1'), hasTouch)
    await expect(game.tile('1.2')).toHaveAccessibleName(/오른쪽/)
    await drag(page, game.tile('1.2'), game.tile('1'), hasTouch, .9)
    await expect(game.tile('2')).toHaveAccessibleName(/오른쪽/)
    await drag(page, game.tile('2'), game.palette('N'), hasTouch)
    await expect(game.tile('2')).toHaveCount(0)
    await game.press(game.button('되돌리기'))
    await expect(game.tile('2')).toHaveAccessibleName(/오른쪽/)
    await game.noHorizontalScroll()
  })

  for (const [world, name] of [['space', '우주 탐험 월드로 바꾸기'], ['sea', '바다 항해 월드로 바꾸기'], ['handheld', '나의 게임기 월드로 바꾸기']]) {
    test(`${world === 'space' ? '@smoke ' : ''}${world} 월드에서 빈 몸체에 놓기`, async ({ page, hasTouch }, info) => {
      if (info.project.name === 'phone') await page.setViewportSize({ width: 390, height: 667 })
      const game = new Game(page)
      await game.fresh()
      await page.evaluate(() => localStorage.setItem('lealnspire.progress', JSON.stringify({
        version: 1, stages: { 1: { completed: true, bestStars: 3, lastProgram: [] } },
      })))
      await page.reload()
      await game.press(game.button('스테이지 목록'))
      await game.press(page.locator('.stage-card').first())
      await game.press(game.button(name))
      await expect(page.locator(`.theme-${world}`)).toBeVisible()
      await game.add('N')
      await drag(page, game.palette('F'), game.button('여기에 넣기'), hasTouch)
      await expect(game.tile('1.1')).toHaveAccessibleName(/앞으로/)
      await game.noHorizontalScroll()
      await page.screenshot({ path: `e2e-results/screens/t7-${info.project.name}-${world}.png` })
    })
  }

  test('자기 몸체와 가득 찬 프로그램에 놓기 거부', async ({ page, hasTouch }) => {
    const game = new Game(page)
    await game.fresh()
    await game.start()
    await game.add('N')
    const empty = game.button('여기에 넣기')
    await drag(page, game.tile('1'), empty, hasTouch, .5, 'reject')
    await expect(empty).toBeVisible()
    for (let i = 1; i < 10; i++) await game.add('F')
    const count = page.locator('.block-budget')
    await expect(count).toContainText('블록 10')
    await expect(game.palette('L')).toBeDisabled()
    await drag(page, game.palette('L'), game.tile('1'), hasTouch, .5, 'disabled')
    await expect(count).toContainText('블록 10')
    await game.press(game.button('되돌리기'))
    await expect(count).toContainText('블록 9')
  })

  test('키보드로 팔레트 블록을 놓고 Enter로 기존 추가', async ({ page }) => {
    const game = new Game(page)
    await game.fresh()
    await game.start()
    await game.palette('F').focus()
    await page.keyboard.press('Shift+Space')
    await expect(page.locator('.drag-preview')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('.workspace[data-drop-over]')).toBeVisible()
    await page.keyboard.press('Space')
    await expect(game.tile('1')).toHaveAccessibleName(/앞으로/)
    await game.palette('L').focus()
    await page.keyboard.press('Enter')
    await expect(game.tile('2')).toHaveAccessibleName(/왼쪽/)
  })
})
