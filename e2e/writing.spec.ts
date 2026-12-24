import { expect, test } from '@playwright/test'
import { profile } from '../src/content/profile'

test('writing is reachable on desktop and mobile, and links back to the timeline', async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/')
    await page.getByRole('link', { name: 'Writing' }).click()
    await expect(page).toHaveURL(/\/writing$/)
    await expect(page.getByRole('heading', { name: 'Writing' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Essays' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Notes & Explorations' })).toBeVisible()
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${profile.siteUrl}/writing`)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /writing\/opengraph-image/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('link', { name: 'Timeline' }).click()
    await expect(page.getByRole('heading', { name: profile.name })).toBeVisible()
  }
})

test('the command palette opens Writing', async ({ page }) => {
  await page.goto('/#openai')
  await expect(page.getByRole('article')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('writing')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/writing$/)
})

test('unknown articles and their files have no public route', async ({ request }) => {
  const slug = 'missing-article-for-smoke-test'
  for (const suffix of ['', '/index.md', '/image.svg']) {
    expect((await request.get(`/writing/${slug}${suffix}`)).status()).toBe(404)
  }
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain(`<loc>${profile.siteUrl}/writing</loc>`)
  expect(sitemap).not.toContain(slug)
})
