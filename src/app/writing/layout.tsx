import { profile } from '@/content/profile'
import styles from './writing.module.css'

export default function WritingLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Site">
        <a className={styles.name} href="/">{profile.name}</a>
        <a href="/">Timeline</a>
        <a href="/resume">Résumé</a>
      </nav>
      {children}
    </main>
  )
}
