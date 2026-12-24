import type { MetadataRoute } from 'next'
import { profile } from '@/content/profile'
import { getArticles } from '@/lib/writing'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: profile.siteUrl },
    { url: `${profile.siteUrl}/resume` },
    { url: `${profile.siteUrl}/writing` },
    ...getArticles(false).map(({ slug }) => ({ url: `${profile.siteUrl}/writing/${slug}` })),
  ]
}
