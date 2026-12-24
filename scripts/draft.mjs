import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const slug = process.argv[2]
if (!slug || slug === 'opengraph-image' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  throw new Error('Use a lowercase URL slug, e.g. npm run draft -- article-title')
}

const directory = `drafts/${slug}`
if (existsSync(directory)) throw new Error(`Already exists: ${directory}`)

mkdirSync('drafts', { recursive: true })
if (existsSync(`writing/${slug}/index.md`)) {
  cpSync(`writing/${slug}`, directory, { recursive: true })
  const original = readFileSync(`${directory}/index.md`, 'utf8')
  writeFileSync(`${directory}/index.md`, original.replace(/^draft:[ \t]+false\b/m, 'draft: true'))
} else {
  mkdirSync(directory)
  const template = readFileSync('docs/article-template.md', 'utf8')
  const today = new Date().toLocaleDateString('sv-SE')
  writeFileSync(`${directory}/index.md`, template.replace('YYYY-MM-DD', today))
}

console.log(`Edit ${directory}/index.md, then run npm run preview and open /writing/${slug}`)
