import type { Locator, Page } from '@playwright/test'
import { expect, fontsReady, Game, test } from './helpers'

async function drag(page: Page, from: Locator, to: Locator, touch: boolean, fraction = .5, outcome: 'drop' | 'reject' | 'disabled' = 'drop', yFraction = .5, inspect?: (move: (x: number, y: number) => Promise<void>) => Promise<void>) {
  await fontsReady(page)
  await from.scrollIntoViewIfNeeded()
  await to.scrollIntoViewIfNeeded()
  const source = (await from.boundingBox())!
  const target = (await to.boundingBox())!
  const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
  const end = { x: target.x + target.width * fraction, y: target.y + target.height * yFraction }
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
      await inspect?.(async (x, y) => { await send('touchMove', [{ x, y }]) })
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
    // T98(사용자 결정 2026-12-12): 반복 틀 위 어디에 놓아도 안으로 — 반복 오른쪽 끝도 이제 '안쪽'
    await drag(page, game.tile('1.1'), game.tile('1'), hasTouch, .9)
    await expect(game.tile('1.2')).toHaveAccessibleName(/왼쪽/)
    // 반복 밖(뒤)으로 빼려면 작업 공간의 빈 곳에 놓는다
    await drag(page, game.tile('1.2'), game.workspace, hasTouch, .5, 'drop', .95)
    await expect(game.tile('2')).toHaveAccessibleName(/왼쪽/)
    await drag(page, game.tile('2'), game.palette('N'), hasTouch)
    await expect(game.tile('2')).toHaveCount(0)
    await game.press(game.button('되돌리기'))
    await expect(game.tile('2')).toHaveAccessibleName(/왼쪽/)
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

  test('T98 반복 틀(괄호) 위 어디에 놓아도 반복 안 끝에 들어간다', async ({ page, hasTouch }) => {
    const game = new Game(page)
    await game.fresh()
    await game.start()
    await game.add('N')
    await drag(page, game.palette('F'), game.button('여기에 넣기'), hasTouch)
    await expect(game.tile('1.1')).toHaveAccessibleName(/앞으로/)
    const frame = game.workspace.locator('.repeat-frame').first()
    // 좁은 화면은 틀이 레이아웃 상자가 없어(display: contents) 반복 머리 타일의 오른쪽 끝으로 확인
    const target = (await frame.boundingBox())?.width ? frame : game.tile('1')
    const frameBox = await frame.boundingBox()
    // 괄호 안 빈 곳(오른쪽 가장자리 20px는 '뒤'라서 그 바로 안쪽)
    await drag(page, game.palette('L'), target, hasTouch, frameBox?.width ? (frameBox.width - 30) / frameBox.width : .97)
    await expect(game.tile('1.2')).toHaveAccessibleName(/왼쪽/)
    await drag(page, game.palette('R'), game.tile('1'), hasTouch, .6)
    await expect(game.tile('1.3')).toHaveAccessibleName(/오른쪽/)
    expect(await game.blockCount()).toBe(4)
    if (target === frame) {
      // 넓은 화면: 괄호 오른쪽 바깥 가장자리는 반복 '뒤'
      const box = (await frame.boundingBox())!
      await drag(page, game.palette('F'), frame, hasTouch, (box.width - 4) / box.width)
      await expect(game.tile('2')).toHaveAccessibleName(/앞으로/)
    }
  })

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

test.describe('T103 반복 빈칸', () => {
  test.use({ hasTouch: true, isMobile: true })
  for (const [width, height] of [[768, 1024], [375, 667], [1024, 768]]) {
    for (const world of ['default', 'handheld']) {
      test(`터치 ${width} ${world}`, async ({ page }, info) => {
        await page.setViewportSize({ width, height })
        const game = new Game(page)
        await game.fresh()
        if (world === 'handheld') {
          await page.evaluate(() => localStorage.setItem('lealnspire.progress', JSON.stringify({
            version: 1, stages: { 1: { completed: true, bestStars: 3, lastProgram: [] } },
          })))
          await page.reload()
          await game.press(game.button('스테이지 목록'))
          await game.press(page.locator('.stage-card').first())
          await game.press(game.button('나의 게임기 월드로 바꾸기'))
        } else await game.start()
        await game.add('N')
        await game.press(game.button('여기에 넣기'))
        await game.add('L')
        await game.press(game.action(/넣기 해제$|선택 해제$/))
        const check = (place: string, inside: boolean) => async (move: (x: number, y: number) => Promise<void>) => {
          const gap = game.workspace.locator('.drop-gap')
          await expect(gap).toHaveAttribute('data-index', '1')
          await expect(game.workspace.locator('.repeat-frame .drop-gap')).toHaveCount(inside ? 1 : 0)
          await expect(gap).toBeInViewport({ ratio: .95 })
          const box = (await gap.boundingBox())!
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
          const node = await gap.elementHandle()
          await move(box.x + box.width / 2, box.y + box.height / 2)
          await page.waitForTimeout(500)
          expect(await gap.evaluate((current, initial) => current === initial, node)).toBe(true)
          await page.screenshot({ path: `e2e-results/screens/t103-${info.project.name}-${width}-${world}-${place}.png` })
        }
        await drag(page, game.palette('F'), game.tile('1'), true, .6, 'drop', .5, check('end', true))
        await expect(game.tile('1.2')).toHaveAccessibleName(/앞으로/)
        await drag(page, game.palette('R'), game.workspace, true, .8, 'drop', .85, check('outside', false))
        await expect(game.tile('2')).toHaveAccessibleName(/오른쪽/)
        await drag(page, game.palette('R'), game.tile('1.2'), true, .2, 'drop', .5, check('middle', true))
        await expect(game.tile('1.1')).toHaveAccessibleName(/왼쪽/)
        await expect(game.tile('1.2')).toHaveAccessibleName(/오른쪽/)
        await expect(game.tile('1.3')).toHaveAccessibleName(/앞으로/)
        await expect(game.tile('2')).toHaveAccessibleName(/오른쪽/)
        await expect(game.workspace.locator('.drop-gap')).toHaveCount(0)
      })
    }
  }
})
