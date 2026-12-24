import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { articleDirectory, getArticle, getArticles, type Article } from '@/lib/writing'

const imageTypes: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}

function images(article: Article) {
  return readdirSync(articleDirectory(article), { withFileTypes: true })
    .filter((file) => file.isFile() && imageTypes[path.extname(file.name).toLowerCase()])
    .map((file) => file.name)
}

export const dynamicParams = false

export function generateStaticParams() {
  return getArticles().flatMap((article) =>
    images(article).map((asset) => ({ slug: article.slug, asset }))
  )
}

type Context = { params: Promise<{ slug: string; asset: string }> }

export async function GET(_request: Request, { params }: Context) {
  const { slug, asset } = await params
  const article = getArticle(slug)
  if (!article || !images(article).includes(asset)) return new Response(null, { status: 404 })

  return new Response(readFileSync(path.join(articleDirectory(article), asset)), {
    headers: {
      'Content-Type': imageTypes[path.extname(asset).toLowerCase()],
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      ...(article.draft && { 'Cache-Control': 'private, no-store' }),
    },
  })
}
