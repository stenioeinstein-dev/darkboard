import { ImageResponse } from 'next/og'

export const contentType = 'image/png'
export const size = {
  width: 32,
  height: 32,
}

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#09090b',
          borderRadius: '8px',
          border: '2px solid #6366f1',
          color: '#818cf8',
          fontWeight: 800,
          fontSize: 22,
        }}
      >
        D
      </div>
    ),
    { ...size }
  )
}
