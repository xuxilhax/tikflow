// TikFlow V1 — shared server helpers.
// Only public, logged-out TikTok web pages are read. No login, no password,
// no signed /api/* endpoints (they return empty without a Playwright session),
// no Euler Stream (its saved key was 401 invalid), no CAPTCHA bypass.
// When TikTok blocks a fetch we return an honest error, never invented numbers.

export const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export type Profile = {
  username: string;
  nickname: string;
  bio: string;
  verified: boolean;
  avatar: string;
  followers: number;
  following: number;
  likes: number;
  videos: number;
  fetchedAt: string;
  source: string;
};

export type VideoInfo = {
  id: string;
  url: string;
  author: string;
  caption: string;
  hashtags: string[];
  sound: string;
  durationSec: number;
  postedAt: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  fetchedAt: string;
  source: string;
};

export type LiveCreator = {
  rank: number;
  name: string;
  username: string;
  points: number;
  pointsText: string;
  live: boolean;
};

const cache = new Map<string, { at: number; value: unknown }>();
export function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  return fn().then((v) => {
    cache.set(key, { at: Date.now(), value: v });
    return v;
  });
}

// Simple in-memory per-IP rate limit: 30 requests / minute per route family.
const hits = new Map<string, number[]>();
export function rateLimited(ip: string, limit = 30): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= limit) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

export function ipOf(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': 'public, s-maxage=60' } });
}

export function err(message: string, status = 502): Response {
  return Response.json({ available: false, error: message, fetchedAt: new Date().toISOString() }, { status });
}

async function fetchText(url: string, timeoutMs = 12000): Promise<string> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: c.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en-US,en;q=0.9' },
    });
    if (!res.ok) throw new Error(`http_${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

function universalData(html: string): Record<string, unknown> | null {
  const m = html.match(/__UNIVERSAL_DATA_FOR_REHYDRATION__[^>]*>(.*?)<\/script>/s);
  if (!m) return null;
  try {
    return JSON.parse(m[1]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function walk(o: unknown, pred: (d: Record<string, unknown>) => boolean): Record<string, unknown> | null {
  if (Array.isArray(o)) {
    for (const v of o) {
      const r = walk(v, pred);
      if (r) return r;
    }
  } else if (o && typeof o === 'object') {
    const d = o as Record<string, unknown>;
    if (pred(d)) return d;
    for (const v of Object.values(d)) {
      const r = walk(v, pred);
      if (r) return r;
    }
  }
  return null;
}

const num = (v: unknown): number => {
  const n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : Number(v);
  return Number.isFinite(n) ? n : 0;
};

export async function fetchProfile(usernameRaw: string): Promise<Profile> {
  const username = usernameRaw.replace(/^@/, '').trim();
  if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) throw new Error('invalid_username');
  const html = await fetchText(`https://www.tiktok.com/@${encodeURIComponent(username)}`);
  const data = universalData(html);
  if (!data) throw new Error('tiktok_blocked_or_unavailable');
  const detail = walk(data, (d) => !!d.userInfo || (!!d.user && !!d.stats)) as Record<string, unknown> | null;
  const info = (detail?.userInfo || detail) as Record<string, unknown>;
  const user = (info?.user || info) as Record<string, unknown>;
  const stats = ((info?.statsV2 || info?.stats || {}) as Record<string, unknown>);
  if (!user || typeof user.uniqueId !== 'string') throw new Error('not_found');
  return {
    username: String(user.uniqueId),
    nickname: String(user.nickname || user.uniqueId),
    bio: String(user.signature || ''),
    verified: user.verified === true,
    avatar: String(user.avatarMedium || user.avatarLarger || ''),
    followers: num(stats.followerCount),
    following: num(stats.followingCount),
    likes: num(stats.heartCount ?? stats.heart),
    videos: num(stats.videoCount),
    fetchedAt: new Date().toISOString(),
    source: 'tiktok.com public profile page',
  };
}

export async function fetchVideo(urlRaw: string): Promise<VideoInfo> {
  const url = urlRaw.trim();
  if (!/^https?:\/\/(www\.)?tiktok\.com\/@[^/]+\/video\/\d+/.test(url) && !/^https?:\/\/vm\.tiktok\.com\//.test(url)) {
    throw new Error('invalid_video_url');
  }
  const html = await fetchText(url);
  const data = universalData(html);
  if (!data) throw new Error('tiktok_blocked_or_unavailable');
  const item = walk(data, (d) => !!d.itemInfo && !!((d.itemInfo as Record<string, unknown>)?.itemStruct)) as Record<string, unknown> | null;
  const struct = ((item?.itemInfo as Record<string, unknown>)?.itemStruct || {}) as Record<string, unknown>;
  const stats = ((struct.statsV2 || struct.stats || {}) as Record<string, unknown>);
  const author = (struct.author as Record<string, unknown>) || {};
  const music = (struct.music as Record<string, unknown>) || {};
  const id = String(struct.id || '');
  if (!id || !struct.desc && num(stats.playCount) === 0 && !author.uniqueId) throw new Error('not_found');
  const hashtags: string[] = [];
  const textExtra = (struct.textExtra as Array<Record<string, unknown>>) || [];
  for (const t of textExtra) if (t.hashtagName) hashtags.push(String(t.hashtagName));
  const challenges = (struct.challenges as Array<Record<string, unknown>>) || [];
  for (const c of challenges) if (c.title && !hashtags.includes(String(c.title))) hashtags.push(String(c.title));
  return {
    id,
    url,
    author: String(author.uniqueId || ''),
    caption: String(struct.desc || ''),
    hashtags,
    sound: String(music.title || 'original sound'),
    durationSec: num(((struct.video as Record<string, unknown>) || {}).duration),
    postedAt: struct.createTime ? new Date(num(struct.createTime) * 1000).toISOString() : '',
    plays: num(stats.playCount),
    likes: num(stats.diggCount),
    comments: num(stats.commentCount),
    shares: num(stats.shareCount),
    saves: num(stats.collectCount),
    fetchedAt: new Date().toISOString(),
    source: 'tiktok.com public video page (TikTokApi Video.info method, page-based)',
  };
}

// ---- TikFlow Score: free, calculated ONLY from the real fetched numbers. ----
export function scoreProfile(p: Profile): {
  score: number;
  grade: string;
  breakdown: { label: string; points: number; max: number; why: string }[];
  engagementPct: number;
  avgLikes: number;
  suggestions: string[];
  estimate30d: { followers: number; basis: string };
} {
  const avgLikes = p.videos > 0 ? p.likes / p.videos : 0;
  const engagementPct = p.followers > 0 ? (avgLikes / p.followers) * 100 : 0;
  const followersPts = Math.min(30, (Math.log10(p.followers + 1) / 8) * 30);
  const engagementPts = Math.min(35, engagementPct >= 5 ? 35 : engagementPct >= 2 ? 25 + engagementPct * 2 : engagementPct * 12);
  const activityPts = Math.min(15, (p.videos / 100) * 15);
  const likesPts = Math.min(20, (Math.log10(avgLikes + 1) / 6) * 20);
  const score = Math.round(Math.min(100, followersPts + engagementPts + activityPts + likesPts));
  const grade = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 55 ? 'B' : score >= 40 ? 'C' : score >= 25 ? 'D' : 'E';
  const breakdown = [
    { label: 'Followers', points: Math.round(followersPts), max: 30, why: `${p.followers.toLocaleString()} followers` },
    { label: 'Engagement', points: Math.round(engagementPts), max: 35, why: `${engagementPct.toFixed(2)}% average likes per follower` },
    { label: 'Activity', points: Math.round(activityPts), max: 15, why: `${p.videos.toLocaleString()} videos posted` },
    { label: 'Average likes', points: Math.round(likesPts), max: 20, why: `${Math.round(avgLikes).toLocaleString()} likes per video on average` },
  ];
  const suggestions: string[] = [];
  if (engagementPct < 1) suggestions.push('Engagement is low — open every video with a strong hook in the first 3 seconds, and reply to comments in your next video.');
  else if (engagementPct < 2) suggestions.push('Engagement is okay — test one new hook style this week and keep the videos that beat your average.');
  else suggestions.push('Engagement is strong — keep the same style that is working and post it more often.');
  if (p.videos < 30) suggestions.push('You have few videos — post at least 3 times a week so TikTok has more to show people.');
  if (p.following > 0 && p.followers > 0 && p.following / p.followers > 1) suggestions.push('You follow more people than follow you — join the Follow tab and follow creators who follow back.');
  if (p.likes === 0 || p.videos === 0) suggestions.push('No video data yet — post your first videos, then check again to get a real score.');
  if (!suggestions.length) suggestions.push('Keep posting what works — check again in a week to see the measured change.');
  // Model guess only: daily growth is estimated from engagement, never presented as measured.
  const dailyRate = Math.min(0.015, Math.max(0.001, engagementPct / 1000));
  const estimate30d = {
    followers: Math.round(p.followers * (1 + dailyRate * 30)),
    basis: 'model guess from engagement — not measured. Check this account again later and TikFlow will show the measured change instead.',
  };
  return { score, grade, breakdown, engagementPct, avgLikes, suggestions, estimate30d };
}

export function parsePoints(s: string): number {
  return Number(s.replace(/,/g, '')) || 0;
}

export async function fetchNepalLive(): Promise<{
  daily: LiveCreator[];
  totalCreators: number;
  liveNow: number;
  observedAt: string;
  source: string;
  sourceUrl: string;
}> {
  const html = await fetchText('https://toktokdata.live/rankings/np/daily', 12000);
  // FAQ JSON-LD gives the board totals honestly, without inventing rows.
  let totalCreators = 0;
  let liveNow = 0;
  const faq = html.match(/"acceptedAnswer":\{"@type":"Answer","text":"(\d+) of the (\d+) creators[^"]*LIVE/);
  if (faq) {
    liveNow = Number(faq[1]);
    totalCreators = Number(faq[2]);
  }
  // Parse the rendered table rows (scripts stripped) — rank, name, @, league,
  // LIVE badge, points. This is the page's own HTML, not the RSC payload,
  // where the LIVE badge is unreliable.
  const noScript = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"');
  const daily: LiveCreator[] = [];
  for (const rowMatch of noScript.matchAll(/<tr[\s\S]*?<\/tr>/g)) {
    const text = rowMatch[0]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const m = text.match(/^(\d+)\s+(.+?)\s+@([A-Za-z0-9_.]+)\s+([A-D][1-5]|—)\b.*?\s([\d,]+)$/);
    if (!m) continue;
    daily.push({
      rank: Number(m[1]),
      name: m[2].replace(/\s+LIVE$/, '').trim(),
      username: m[3],
      points: parsePoints(m[5]),
      pointsText: m[5],
      live: /\bLIVE\b/.test(text),
    });
    if (daily.length >= 10) break;
  }
  if (!daily.length) throw new Error('tiktokdata_blocked_or_unavailable');
  return {
    daily,
    totalCreators,
    liveNow,
    observedAt: new Date().toISOString(),
    source: 'toktokdata.live — TikTok LIVE daily ranking in Nepal, observed from TikTok’s own board, updated every 15 minutes',
    sourceUrl: 'https://toktokdata.live/rankings/np/daily',
  };
}
