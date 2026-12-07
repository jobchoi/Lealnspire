import { expect, Game, test } from './helpers'

for (const { locale, title, closeName } of [
  { locale: 'ko', title: '오픈소스 출처', closeName: '닫기' },
  { locale: 'en', title: 'Open-source credits', closeName: 'Close' },
]) {
  test(`@layout ${locale === 'ko' ? '@smoke ' : ''}${locale} 홈에서 오픈소스 출처를 열고 닫는다`, async ({ page }, info) => {
    const game = new Game(page)
    await page.goto(`/?lang=${locale}`)
    const trigger = game.button(title)
    await game.press(trigger)
    const dialog = page.getByRole('dialog', { name: title })
    const close = dialog.getByRole('button', { name: closeName })
    await expect(dialog).toBeFocused()
    await expect(dialog).toContainText('Tabler Icons 3.55.0 (MIT)')
    await expect(dialog).toContainText('lucide-static 1.86.0 (ISC)')
    for (const icon of ['robot', 'rotate-ccw', 'rotate-cw', 'repeat-2']) {
      await expect(dialog.getByText(icon, { exact: true })).toBeVisible()
    }
    for (const button of [trigger, close]) {
      const bounds = await button.boundingBox()
      expect(bounds?.width).toBeGreaterThanOrEqual(44)
      expect(bounds?.height).toBeGreaterThanOrEqual(44)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await page.screenshot({ path: `e2e-results/screens/${info.project.name}-credits-${locale}.png` })

    await page.keyboard.press('Shift+Tab')
    await expect(close).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await game.press(trigger)
    await game.press(close)
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
}
