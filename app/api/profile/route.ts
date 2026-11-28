import { cached, err, fetchProfile, ipOf, json, rateLimited, scoreProfile } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  const username = new URL(req.url).searchParams.get('username')?.trim() || '';
  if (!username) return err('username_required', 400);
  try {
    const profile = await cached(`profile:${username.toLowerCase()}`, 10 * 60 * 1000, () => fetchProfile(username));
    const s = scoreProfile(profile);
    return json({ available: true, profile, score: s.score, grade: s.grade, breakdown: s.breakdown, engagementPct: Number(s.engagementPct.toFixed(2)), avgLikes: Math.round(s.avgLikes), suggestions: s.suggestions, estimate30d: s.estimate30d });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'tiktok_blocked_or_unavailable';
    if (msg === 'invalid_username') return err('invalid_username', 400);
    if (msg === 'not_found') return err('account_not_found_or_private', 404);
    return err('couldnt_fetch_right_now_try_again');
  }
}
