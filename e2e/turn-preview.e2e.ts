import { expect, Game, test } from './helpers'

/** T99: 회전 블록이 '그쪽으로 이동'으로 읽히던 문제 — 블록에 손가락·마우스를 대면 고스트 로봇이 그 블록 하나의 결과를 미리 보여 준다 */
test('처음 온 사용자: 회전 블록에 대 보면 로봇이 제자리에서 도는 미리보기가 뜨고, 앞으로는 한 칸 앞에 뜬다 @smoke', async ({ page }, info) => {
  const g = new Game(page)
  await g.fresh(); await g.start()
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
  const ghost = page.locator('.board-ghost')
  const status = page.locator('.preview-status')
  await expect(ghost, '처음에는 미리보기 없음').toHaveCount(0)

  const right = g.palette('R')
  if (touch) await right.tap(); else await right.hover()
  await expect(ghost).toHaveAttribute('data-ghost', 'turnRight')
  await expect(status).toContainText('제자리')
  await expect(page.locator('.board-robot'), '실제 로봇은 하나 그대로').toHaveCount(1)
  // 고스트와 실제 로봇 중심 사이 거리(px): 회전은 같은 칸, 앞으로는 한 칸 떨어짐
  const gap = async () => {
    await page.waitForTimeout(800)
    const [a, b] = [await ghost.boundingBox(), await page.locator('.board-robot').boundingBox()]
    return Math.hypot(a!.x + a!.width / 2 - b!.x - b!.width / 2, a!.y + a!.height / 2 - b!.y - b!.height / 2)
  }
  expect(await gap(), '회전은 제자리').toBeLessThan(15)
  await page.screenshot({ path: `e2e-results/screens/${info.project.name}-t99-turn-preview.png` })

  if (touch) {
    expect(await g.blockCount(), '누르기로 넣기는 그대로').toBe(1)
    await expect(ghost, '터치 미리보기는 잠시 뒤 사라짐').toHaveCount(0, { timeout: 4000 })
    await g.remove('1')
  } else {
    expect(await g.blockCount(), '마우스를 대기만 하면 블록이 추가되지 않음').toBe(0)
    await g.palette('F').hover()
    await expect(ghost).toHaveAttribute('data-ghost', 'forward')
    expect(await gap(), '앞으로는 한 칸 앞').toBeGreaterThan(40)
    await page.screenshot({ path: `e2e-results/screens/${info.project.name}-t99-forward-preview.png` })
    await page.mouse.move(0, 0)
    await expect(ghost, '마우스를 떼면 사라짐').toHaveCount(0)
  }

  // 실행 중에는 미리보기가 나오지 않음, 정답 실행은 그대로 성공
  await g.build('F F')
  await g.speed('빠르게')
  const result = await g.runToEnd()
  expect(result).toMatch(/성공|별 \d개|★/)
})
