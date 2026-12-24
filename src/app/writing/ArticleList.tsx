'use client'

import { useState } from 'react'
import type { Article } from '@/lib/writing'
import styles from './writing.module.css'

type Listing = Omit<Article, 'body'> & { displayDate: string }

export default function ArticleList({ articles }: { articles: Listing[] }) {
  const [category, setCategory] = useState<string | null>(null)
  const categories = [...new Set(articles.map((article) => article.category))].sort()

  function section(type: Article['section'], title: string) {
    const entries = articles.filter((a) => a.section === type && (!category || category === a.category))
    if (category && !entries.length) return null

    return (
      <section className={styles.section} aria-labelledby={type}>
        <h2 id={type}>{title}</h2>
        {entries.length ? (
          <ul>
            {entries.map((article) => (
              <li key={article.slug}>
                <a className={styles.entry} href={`/writing/${article.slug}`}>
                  <div className={styles.meta}>
                    {article.draft && <strong>Draft</strong>}
                    {article.featured && <strong>Featured</strong>}
                    <span>{article.category}</span>
                    <time dateTime={article.date}>{article.displayDate}</time>
                  </div>
                  <h3>{article.title}</h3>
                  {article.description && <p>{article.description}</p>}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No {type === 'essay' ? 'essays' : 'notes'} published yet.</p>
        )}
      </section>
    )
  }

  return (
    <>
      {categories.length > 1 && (
        <div className={styles.filters} role="group" aria-label="Filter by category">
          {[null, ...categories].map((item) => (
            <button
              key={item ?? ''}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item ?? 'All'}
            </button>
          ))}
        </div>
      )}
      {section('essay', 'Essays')}
      {section('note', 'Notes & Explorations')}
    </>
  )
}
