import { cached, err, fetchNepalLive, fetchProfile, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

// V1 Follow board: the server validates a TikTok @ live and returns today's
// suggested board (Nepal LIVE top creators, LIVE first). The visitor's own
// joins / follows are stored on their device (localStorage) — no account,
// no database needed for V1. Supabase is optional, see supabase/schema.sql.
export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  try {
    const board = await cached('nepal-live', 15 * 60 * 1000, () => fetchNepalLive());
    const suggested = [...board.daily].sort((x, y) => Number(y.live) - Number(x.live));
    return json({ available: true, suggested, totalCreators: board.totalCreators, liveNow: board.liveNow, observedAt: board.observedAt, source: board.source, note: 'Follow these real creators on TikTok. They may follow you back — TikFlow never promises followers. Verify with Check my followers now.' });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}

export async function POST(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  try {
    const body = (await req.json()) as { username?: string };
    const username = String(body.username || '').trim();
    if (!username) return err('username_required', 400);
    const profile = await fetchProfile(username);
    return json({ available: true, joined: { username: profile.username, nickname: profile.nickname, followers: profile.followers, joinedAt: new Date().toISOString(), followersAtJoin: profile.followers }, note: 'Verified live on TikTok. Save this on your device, follow people on the board, then use Verify to re-check your real follower count.' });
  } catch {
    return err('account_not_found_or_private', 404);
  }
}
