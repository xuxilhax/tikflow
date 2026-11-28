import { err, fetchProfile, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

// Verify: re-read the real follower count live and compare with the count
// the visitor saved when they joined. This is the honest proof — TikTok
// does not confirm follow-backs to a logged-out site, so we never claim it did.
export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  const q = new URL(req.url).searchParams;
  const username = q.get('username')?.trim() || '';
  const before = Number(q.get('before') || '0');
  if (!username) return err('username_required', 400);
  try {
    const profile = await fetchProfile(username);
    const change = before > 0 ? profile.followers - before : 0;
    return json({ available: true, username: profile.username, followersNow: profile.followers, followersBefore: before > 0 ? before : null, change: before > 0 ? change : null, checkedAt: profile.fetchedAt, note: before > 0 ? 'Change since you joined, from TikTok’s own numbers.' : 'No before-count was saved, so no change can be shown yet. Join the Follow board first.' });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}
