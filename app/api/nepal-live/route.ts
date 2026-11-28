import { cached, err, fetchNepalLive, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  try {
    const board = await cached('nepal-live', 15 * 60 * 1000, () => fetchNepalLive());
    return json({ available: true, ...board });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}
