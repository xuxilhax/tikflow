import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000000',
};

export const metadata: Metadata = {
  title: 'TikFlow — Viral Radar Nepal | Free TikTok Report',
  description:
    '1 tap garnus, full report paunus. Free TikTok report for Nepali creators: Viral Score, Nepal LIVE rank, best post time (Nepal time), copy caption + hashtags. Real numbers only, no password, no sign-up.',
  openGraph: {
    title: 'TikFlow — Viral Radar Nepal 🔥',
    description:
      'Tap once, get your full TikTok report: score, Nepal LIVE rank, best post time, copy-ready caption. Free, real numbers only.',
    type: 'website',
    locale: 'en_US',
    siteName: 'TikFlow',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TikFlow — Viral Radar Nepal 🔥',
    description:
      '1 tap. Full TikTok report. Score, Nepal LIVE rank, best post time, copy caption. Free for Nepali creators.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
