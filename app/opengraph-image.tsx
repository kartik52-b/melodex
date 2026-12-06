import { ImageResponse } from 'next/og'

export const alt = 'NAUX · The aux, handled'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: 72,
          background: '#101010',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 220, fontWeight: 900, lineHeight: 1, color: '#ff6338' }}>NAUX</div>
        <div style={{ display: 'flex', fontSize: 56, color: '#f5ebdd' }}>The aux, handled.</div>
      </div>
    ),
    size,
  )
}
