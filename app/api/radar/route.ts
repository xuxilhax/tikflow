import {
  cached,
  err,
  fetchNepalRank,
  fetchProfile,
  fetchVideo,
  ipOf,
  json,
  rateLimited,
  scoreProfile,
} from '@/lib/tiktok';
import {
  analyseVideo,
  copyPack,
  fetchInstagram,
  fetchYoutubeSearch,
  nextPostWindow,
  profileInsights,
} from '@/lib/radar';

export const dynamic = 'force-dynamic';

// Viral Radar: one tap -> one detailed report.
// Accepts ?username=@name or ?url=<tiktok video link>.
// Every source is isolated: TikTok profile is the only required
// source; video, Nepal LIVE rank, Instagram and YouTube each report
// their own ok/error status and never invent data.
export async function GET(req: Request) {
  if (rateLimited(ipOf(req), 20)) return err('rate_limited_try_again_in_a_minute', 429);
  const url = new URL(req.url);
  const videoUrl = (url.searchParams.get('url') || '').trim();
  let username = (url.searchParams.get('username') || '').replace(/^@/, '').trim();

  try {
    let video = null;
    let videoAnalysis = null;
    let videoStatus: { ok: boolean; error?: string } = { ok: false, error: 'no_video_link' };
    if (videoUrl) {
      try {
        video = await cached(`video:${videoUrl}`, 10 * 60 * 1000, () => fetchVideo(videoUrl));
        videoAnalysis = analyseVideo(video);
        videoStatus = { ok: true };
        if (!username && video.author) username = video.author;
      } catch (e) {
        videoStatus = { ok: false, error: e instanceof Error ? e.message : 'video_fetch_failed' };
        if (!username) return err('couldnt_fetch_that_video_check_the_link', 404);
      }
    }
    if (!username) return err('give_a_tiktok_name_or_video_link', 400);

    const profile = await cached(`profile:${username.toLowerCase()}`, 10 * 60 * 1000, () =>
      fetchProfile(username),
    );
    const scored = scoreProfile(profile);
    const insights = profileInsights(profile);

    const [nepal, instagram, youtube] = await Promise.all([
      cached(`nepal-rank:${profile.username.toLowerCase()}`, 15 * 60 * 1000, () =>
        fetchNepalRank(profile.username),
      ).then(
        (v) => ({ ok: true as const, ...v }),
        (e) => ({ ok: false as const, error: e instanceof Error ? e.message : 'nepal_board_failed' }),
      ),
      cached(`ig:${profile.username.toLowerCase()}`, 30 * 60 * 1000, () =>
        fetchInstagram(profile.username),
      ).then(
        (v) => ({ ok: true as const, ...v }),
        (e) => ({ ok: false as const, error: e instanceof Error ? e.message : 'instagram_failed' }),
      ),
      cached('yt:nepali-viral-song', 30 * 60 * 1000, () => fetchYoutubeSearch('nepali viral song', 6)).then(
        (v) => ({ ok: true as const, ...v }),
        (e) => ({ ok: false as const, error: e instanceof Error ? e.message : 'youtube_failed' }),
      ),
    ]);

    return json({
      available: true,
      radar: true,
      fetchedAt: new Date().toISOString(),
      profile,
      score: scored.score,
      grade: scored.grade,
      breakdown: scored.breakdown,
      suggestions: scored.suggestions,
      estimate30d: scored.estimate30d,
      insights,
      video,
      videoAnalysis,
      videoStatus,
      nepal,
      instagram,
      youtube,
      postPlan: nextPostWindow(),
      pack: copyPack(profile, video),
      shareText: `Mero TikFlow Viral Radar report 🇳🇵\n@${profile.username} — Score ${scored.score}/100 (Grade ${scored.grade})\n${profile.followers.toLocaleString()} followers • ${profile.likes.toLocaleString()} likes\nTap garnus, afno report paunus — TikFlow`,
      sources: [
        'TikTok public profile/video pages (exact statsV2 counts)',
        'Nepal LIVE board (TikTools / toktokdata.live)',
        'Instagram public profile (same @ handle)',
        'YouTube public search (Nepali viral songs)',
        'Nepal post-time research 2026 (NPT)',
        'Extraction specs: api-anything (MIT)',
      ],
    });
  } catch {
    return err('couldnt_fetch_right_now_try_again');
  }
}
