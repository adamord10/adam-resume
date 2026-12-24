import type { Metadata } from 'next'
import { profile } from '@/content/profile'
import { displayDate, getArticles, previewDrafts } from '@/lib/writing'
import ArticleList from './ArticleList'
import styles from './writing.module.css'

const description = 'Essays, notes, and explorations on mathematics, AI, entrepreneurship, and philosophy.'
const title = `Writing — ${profile.name}`

export const metadata: Metadata = {
  title: 'Writing',
  description,
  alternates: { canonical: '/writing' },
  openGraph: { title, description, type: 'website', url: '/writing' },
  twitter: { card: 'summary_large_image', title, description },
  ...(previewDrafts && { robots: { index: false, follow: false } }),
}

export default function WritingPage() {
  const articles = getArticles().map(({ body, ...article }) => ({
    ...article, displayDate: displayDate(article.date),
  }))
  return (
    <>
      <header className={styles.intro}>
        <h1>Writing</h1>
        <p>On mathematics, AI, entrepreneurship, and philosophy.</p>
        <svg className={styles.mark} viewBox="0 0 200 100" fill="none" aria-hidden="true">
          {Array.from({ length: 15 }, (_, i) => (
            <path
              key={i}
              d={`M 2 ${82 - i * 4} C 85 ${82 + i * 2}, 115 ${18 - i * 2}, 198 ${18 + i * 4}`}
              stroke={i === 0 ? 'var(--accent)' : 'currentColor'}
              strokeWidth={i === 0 ? 2.4 : 0.85}
            />
          ))}
        </svg>
      </header>
      <ArticleList articles={articles} />
    </>
  )
}
