import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TikFlow — Check your TikTok. Grow your TikTok.',
  description: 'Free, no sign-up. Check any TikTok account, check one video, follow creators, and see who is LIVE in Nepal — all from real public TikTok numbers.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
