import { cached, err, fetchProfile, ipOf, json, rateLimited, scoreProfile } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  const q = new URL(req.url).searchParams;
  const a = q.get('a')?.trim() || '';
  const b = q.get('b')?.trim() || '';
  if (!a || !b) return err('two_usernames_required', 400);
  try {
    const [pa, pb] = await Promise.all([
      cached(`profile:${a.toLowerCase()}`, 10 * 60 * 1000, () => fetchProfile(a)),
      cached(`profile:${b.toLowerCase()}`, 10 * 60 * 1000, () => fetchProfile(b)),
    ]);
    const sa = scoreProfile(pa);
    const sb = scoreProfile(pb);
    const winner = sa.score === sb.score ? null : sa.score > sb.score ? pa.username : pb.username;
    return json({ available: true, a: { profile: pa, score: sa.score, grade: sa.grade }, b: { profile: pb, score: sb.score, grade: sb.grade }, winner, note: 'Winner is the higher TikFlow Score, calculated from real public numbers. It is an estimate, not an official TikTok rank.' });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}
