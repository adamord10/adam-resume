import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'

export const previewDrafts =
  process.env.NODE_ENV === 'development' &&
  process.env.npm_lifecycle_event === 'preview' &&
  !process.env.VERCEL

// Keep the private directory out of Next's production filesystem traces.
const draftFolder = process.env.NODE_ENV === 'production' ? null : path.join(process.cwd(), 'drafts')
const publishedFolder = path.join(process.cwd(), 'writing')

export const sections = {
  essay: 'Essays',
  note: 'Notes & Explorations',
}

export type Article = {
  slug: string
  title: string
  description?: string
  date: string
  section: keyof typeof sections
  category: string
  featured: boolean
  draft: boolean
  body: string
}

function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function parseArticle(slug: string, source: string): Article {
  const markdown = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(markdown)
  if (!match) throw new Error(`${slug}: missing YAML front matter`)

  const { title, description, date, section, category, featured, draft } = parse(match[1]) ?? {}
  if (!nonempty(title) || !nonempty(category) || (description != null && !nonempty(description))) {
    throw new Error(`${slug}: provide a title, category and optional description as text`)
  }
  if (!nonempty(date) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error(`${slug}: date must be a valid YYYY-MM-DD`)
  }
  if (section !== 'essay' && section !== 'note') {
    throw new Error(`${slug}: section must be essay or note`)
  }
  if (typeof featured !== 'boolean' || typeof draft !== 'boolean') {
    throw new Error(`${slug}: set featured and draft to true or false`)
  }

  return {
    slug, title: title.trim(), description: description?.trim(), date, section,
    category: category.trim(), featured, draft, body: markdown.slice(match[0].length).trim(),
  }
}

export function articleDirectory(article: Article) {
  return path.join(article.draft && draftFolder ? draftFolder : publishedFolder, article.slug)
}

// Only directories discovered on disk can be looked up. A URL is never a file path.
export function getArticles(includeDrafts = previewDrafts): Article[] {
  const articles = new Map<string, Article>()
  const folders = includeDrafts && draftFolder ? [publishedFolder, draftFolder] : [publishedFolder]
  for (const root of folders) {
    if (!existsSync(root)) continue
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const slug = entry.name
      const file = path.join(root, slug, 'index.md')
      if (!existsSync(file)) continue
      if (slug === 'opengraph-image' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid article URL: ${slug}. Use lowercase words separated by hyphens.`)
      }
      const article = parseArticle(slug, readFileSync(file, 'utf8'))
      if (root === draftFolder) {
        // A private revision shadows the public version only in local preview.
        articles.set(slug, { ...article, draft: true })
      } else if (!article.draft) {
        articles.set(slug, article)
      }
    }
  }
  return [...articles.values()].sort((a, b) =>
    Number(b.featured) - Number(a.featured) || b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
  )
}

export function getArticle(slug: string) {
  return getArticles().find((article) => article.slug === slug)
}

export function displayDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
}
