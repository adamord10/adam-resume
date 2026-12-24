import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test, vi } from 'vitest'
import { displayDate, parseArticle } from './writing'

const markdown = `---
title: "Title: subtitle"
section: note
category: Physics
date: 2024-02-29
featured: false
draft: false
---

Inline $x$.

---

More text.`

test('reads Windows Markdown with a custom category and preserves the body', () => {
  const article = parseArticle('example', '\uFEFF' + markdown.replaceAll('\n', '\r\n'))
  expect(article).toMatchObject({
    slug: 'example', title: 'Title: subtitle', section: 'note', category: 'Physics',
    featured: false, draft: false, body: 'Inline $x$.\n\n---\n\nMore text.',
  })
  expect(displayDate(article.date)).toBe('Feb 29, 2024')
})

test.each([
  ['2024-02-29', '2025-02-29'],
  ['draft: false', ''],
  ['draft: false', 'draft: "false"'],
  ['featured: false', 'featured: yes'],
  ['section: note', 'section: notes'],
  ['category: Physics', 'category: ""'],
])('rejects malformed or missing metadata for %s', (before, after) => {
  expect(() => parseArticle('example', markdown.replace(before, after))).toThrow(/example/)
})

test('only local preview can see private drafts, assets and revisions', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'writing-test-'))
  const save = (folder: string, content: string) => {
    mkdirSync(path.join(root, folder), { recursive: true })
    writeFileSync(path.join(root, folder, 'index.md'), content)
  }
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root)
  try {
    vi.resetModules()
    const { getArticles, getArticle, articleDirectory } = await import('./writing')
    expect(getArticles()).toEqual([])
    save('writing/pinned', markdown.replace('featured: false', 'featured: true'))
    save('writing/newer', markdown.replace('2024-02-29', '2026-01-01'))
    save('writing/hidden', markdown.replace('draft: false', 'draft: true'))
    save('drafts/private', markdown) // Even after setting draft to false, the folder is private.
    save('drafts/newer', markdown.replace('Inline', 'Revision'))

    const published = getArticles()
    expect(published.map((entry) => entry.slug)).toEqual(['pinned', 'newer'])
    expect(published[1].body).toContain('Inline')
    expect(articleDirectory(published[1])).toBe(path.join(root, 'writing/newer'))
    expect(getArticle('private')).toBeUndefined()
    expect(getArticle('hidden')).toBeUndefined()
    expect(getArticle('../drafts/private')).toBeUndefined()

    const preview = getArticles(true)
    expect(preview.filter((entry) => entry.draft).map((entry) => entry.slug)).toEqual(['newer', 'private'])
    expect(preview[1].body).toContain('Revision')
    expect(articleDirectory(preview[1])).toBe(path.join(root, 'drafts/newer'))

    save('drafts/unfinished', 'incomplete')
    expect(getArticles(false)).toEqual(published)
  } finally {
    cwd.mockRestore()
    rmSync(root, { recursive: true, force: true })
  }
})
