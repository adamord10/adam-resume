import { ImageResponse } from 'next/og'
import { profile } from '@/content/profile'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = `Writing by ${profile.name}`

export default function WritingImage() {
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
      justifyContent: 'center', background: 'white', padding: 90, color: '#111',
    }}>
      <div style={{ display: 'flex', color: '#15803d', fontSize: 44 }}>{profile.name}</div>
      <div style={{ display: 'flex', fontSize: 140, fontWeight: 700 }}>Writing</div>
      <div style={{ display: 'flex', fontSize: 42, color: '#666', marginTop: 24 }}>
        Essays · Notes &amp; Explorations
      </div>
    </div>,
    size
  )
}
