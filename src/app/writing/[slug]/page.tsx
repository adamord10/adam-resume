import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import TangentPlot from '@/components/Writing/TangentPlot'
import { profile } from '@/content/profile'
import { displayDate, getArticle, getArticles, sections } from '@/lib/writing'
import 'katex/dist/katex.min.css'
import styles from '../writing.module.css'

export const dynamicParams = false

export function generateStaticParams() {
  return getArticles().map(({ slug }) => ({ slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticle((await params).slug)
  if (!article) notFound()
  if (article.draft) {
    return { title: 'Draft preview', robots: { index: false, follow: false }, referrer: 'no-referrer' }
  }
  const title = `${article.title} — ${profile.name}`
  const url = `/writing/${article.slug}`
  const images = ['/writing/opengraph-image']
  const description = article.description ?? `${article.title} by ${profile.name} · ${article.category}`
  return {
    title: article.title,
    description,
    authors: [{ name: profile.name, url: profile.siteUrl }],
    alternates: { canonical: url },
    openGraph: {
      type: 'article', url, title, description, images, publishedTime: article.date,
      authors: [profile.name], section: article.category,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).slug)
  if (!article) notFound()
  return (
    <article className={styles.article}>
      <header>
        <a className={styles.back} href="/writing">← Writing</a>
        <h1>{article.title}</h1>
        <div className={styles.meta}>
          {article.draft && <strong>Local draft</strong>}
          <span>{sections[article.section]}</span>
          <span>{article.category}</span>
          <time dateTime={article.date}>{displayDate(article.date)}</time>
        </div>
      </header>
      <div className={styles.prose}>
        <Markdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          skipHtml
          components={{
            pre({ node, children }) {
              const code = node?.children[0]
              if (code?.type === 'element' && Array.isArray(code.properties.className) &&
                  code.properties.className.includes('language-tangent-plot')) {
                return <TangentPlot />
              }
              return <pre>{children}</pre>
            },
            table({ children }) {
              return <div className={styles.table}><table>{children}</table></div>
            },
            img({ src, alt, title }) {
              if (typeof src !== 'string' || !src) return null
              const local = !src.startsWith('/') && !src.includes(':')
              const url = local ? `/writing/${article.slug}/${src}` : src
              return <img loading="lazy" src={url} alt={alt ?? ''} title={title} />
            },
          }}
        >
          {article.body}
        </Markdown>
      </div>
      <footer><a className={styles.back} href="/writing">← All writing</a></footer>
    </article>
  )
}
