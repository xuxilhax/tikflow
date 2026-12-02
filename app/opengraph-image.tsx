import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'TikFlow — Viral Radar Nepal. 1 tap, full TikTok report. Free.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Share preview for WhatsApp / TikTok / Facebook links.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#000000',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          padding: 60,
        }}
      >
        <div style={{ display: 'flex', fontSize: 64, fontWeight: 900 }}>
          <span>Tik</span>
          <span style={{ color: '#fe2c55' }}>Flow</span>
        </div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 900, marginTop: 24, textAlign: 'center' }}>
          Viral Radar Nepal
        </div>
        <div style={{ display: 'flex', fontSize: 40, color: '#bbbbbb', marginTop: 24, textAlign: 'center' }}>
          1 tap. Full TikTok report. Free.
        </div>
        <div style={{ display: 'flex', fontSize: 32, color: '#25f4ee', marginTop: 20 }}>
          Score · Nepal LIVE rank · Best post time · Copy caption
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#888888', marginTop: 28 }}>
          Real numbers only · No password · For Nepali creators
        </div>
      </div>
    ),
    size,
  );
}
