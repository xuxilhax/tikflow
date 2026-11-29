import { cached, err, fetchNepalLive, fetchNepalLiveTikTools, ipOf, json, rateLimited } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (rateLimited(ipOf(req))) return err('rate_limited_try_again_in_a_minute', 429);
  try {
    const board = await cached('nepal-live', 15 * 60 * 1000, async () => {
      // TikTools first when its server-side key is set; fall back to the
      // toktokdata.live board scrape when the key is missing or the call fails.
      if (process.env.TIKTOOLS_API_KEY) {
        try {
          return await fetchNepalLiveTikTools();
        } catch {
          // fall through to the scrape below
        }
      }
      return fetchNepalLive();
    });
    return json({ available: true, ...board });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}
