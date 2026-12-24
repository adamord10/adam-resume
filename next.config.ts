import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  outputFileTracingExcludes: { '/*': ['./drafts/**/*'] },
}

export default nextConfig
