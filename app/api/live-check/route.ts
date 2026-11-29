import { cached, err, fetchLiveStatusTikTools, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  if (!process.env.TIKTOOLS_API_KEY) return err('live_check_needs_key', 503);
  const username = new URL(req.url).searchParams.get('username')?.trim() || '';
  if (!username) return err('username_required', 400);
  try {
    const s = await cached(`live-check:${username.toLowerCase()}`, 60 * 1000, () => fetchLiveStatusTikTools(username));
    return json({
      available: true,
      username: s.username,
      is_live: s.is_live,
      live_status: s.live_status,
      room_id: s.room_id,
      fetchedAt: new Date().toISOString(),
      source: 'tik.tools',
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'tiktools_bad_response';
    if (msg === 'invalid_username') return err('invalid_username', 400);
    if (msg === 'tiktools_key_missing') return err('live_check_needs_key', 503);
    return err('couldnt_fetch_right_now_try_again');
  }
}
