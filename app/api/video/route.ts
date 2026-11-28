import { cached, err, fetchVideo, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  const url = new URL(req.url).searchParams.get('url')?.trim() || '';
  if (!url) return err('video_url_required', 400);
  try {
    const video = await cached(`video:${url}`, 10 * 60 * 1000, () => fetchVideo(url));
    const engagementPct = video.plays > 0 ? Number(((video.likes / video.plays) * 100).toFixed(2)) : 0;
    return json({ available: true, video, engagementPct });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'tiktok_blocked_or_unavailable';
    if (msg === 'invalid_video_url') return err('invalid_video_url', 400);
    if (msg === 'not_found') return err('video_not_found_private_or_deleted', 404);
    return err('couldnt_fetch_right_now_try_again');
  }
}
