import { expect, test } from '@playwright/test'

test('timeline loads and opens an entry', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Adam Ord' })).toBeVisible()
  await page.getByRole('button', { name: /Redo/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Account Executive Intern' })).toBeVisible()
  await expect(page).toHaveURL(/#redo/)
})

test('default state shows education and background', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Applied and Computational Math Emphasis (ACME)')).toBeVisible()
  await expect(page.getByText('Eagle Scout')).toBeVisible()
})

test('solo stove card opens its entry', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Solo Stove/ }).first().click()
  await expect(page.getByRole('heading', { name: 'Associate' })).toBeVisible()
  await expect(page.getByText('2020 – 2022 · 3 yrs · Grapevine, TX')).toBeVisible()
})

test('unknown hash falls back to the about state', async ({ page }) => {
  await page.goto('/#does-not-exist')
  await expect(page.getByText('pick a point on the timeline')).toBeVisible()
})

test('back button and clear control restore the about state', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Redo/ }).first().click()
  await expect(page).toHaveURL(/#redo/)
  await page.goBack()
  await expect(page.getByText('pick a point on the timeline')).toBeVisible()
  await page.getByRole('button', { name: /NEXU/ }).first().click()
  await page.getByRole('button', { name: 'return to Education and Background' }).click()
  await expect(page.getByText('pick a point on the timeline')).toBeVisible()
})

test('command palette jumps to an entry', async ({ page }) => {
  await page.goto('/#openai')
  await expect(page.getByRole('article')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('jump to…').fill('halverson')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Teaching Assistant' })).toBeVisible()
  await expect(page).toHaveURL(/#halverson-ta/)
})

test('resume page renders with education and additional sections', async ({ page }) => {
  await page.goto('/resume')
  await expect(page.getByRole('heading', { name: 'Adam Ord' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Education' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Additional' })).toBeVisible()
  await expect(page.getByText('Solo Stove')).toBeVisible()
  await expect(page.getByText('Sep 2025 – Dec 2026')).toBeVisible()
  await expect(page.getByText('Sep 2026 – Apr 30, 2027 (expected)')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'over 250 students' })).toBeVisible()
})

test('Campus Lead entry shows the logo, three highlights and all workshop photos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const openai = page.getByRole('button', { name: /OpenAI Student Collective/ })
  await expect(openai.locator('img')).toHaveAttribute('src', '/logos/openai.jpg')
  await openai.click()
  const detail = page.getByRole('article')
  await expect(detail.getByRole('listitem')).toHaveText([
    /over 250 students.*largest U.S. workshop of the year/,
    /Led build nights with Leland.*Daentra/,
    /after interviews.*OpenAI staff and BYU faculty/,
  ])
  await expect(detail.getByRole('link', { name: /Daentra/ })).toHaveCount(0)
  const photos = detail.getByRole('img')
  await expect(photos).toHaveCount(3)
  for (const photo of await photos.all()) {
    await expect(photo).toBeVisible()
    await expect(photo).not.toHaveJSProperty('naturalWidth', 0)
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(() => detail.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('timeline explains its scale and preserves expected dates on mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const timeline = page.getByRole('navigation', { name: 'Career timeline' })
  const openai = page.getByRole('button', { name: /OpenAI Student Collective/ })
  for (const width of [701, 820, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(timeline).toHaveAccessibleDescription(/compressed.*2025 and 2026/)
    await expect(timeline.getByText('2027', { exact: true })).toBeVisible()
    await expect(openai).toContainText('Sep 2026 – Apr 30, 2027 (expected)')
    const boxes = await timeline.getByRole('button').evaluateAll((buttons) =>
      buttons.map((b) => b.getBoundingClientRect().toJSON())
    )
    for (const [i, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0)
      expect(a.right).toBeLessThanOrEqual(width)
      for (const b of boxes.slice(i + 1)) {
        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)
      }
    }
  }
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(timeline).toBeHidden()
  await openai.click()
  await expect(page).toHaveURL(/#openai$/)
  await expect(page.getByRole('article')).toContainText('Apr 30, 2027 (expected) · 8 mos planned')
  await page.getByRole('button', { name: /Halverson/ }).click()
  await expect(page.getByRole('article')).toContainText('Sep 2025 – Dec 2026')
})
