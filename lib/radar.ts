// TikFlow Viral Radar — multi-source detail layer.
// Extraction specs ported from api-anything (github.com/goodnight000/
// api-anything, MIT license): instagram.getProfile (Relay
// xig_user_by_username embedded JSON) and youtube.search (public
// results page videoRenderer data). TikTok extraction lives in
// lib/tiktok.ts. Every source fails alone: one blocked site never
// kills the report, and nothing here invents numbers.

import type { Profile, VideoInfo } from './tiktok';

const IG_HEADERS: Record<string, string> = {
  accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
  'accept-language': 'en-US,en;q=0.9',
  priority: 'u=0, i',
  'sec-ch-ua': '"Google Chrome";v="153", "Not_A Brand";v="8", "Chromium";v="153"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"macOS"',
  'sec-fetch-dest': 'document',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-site': 'none',
  'sec-fetch-user': '?1',
  'upgrade-insecure-requests': '1',
  'user-agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36',
};

const YT_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

async function fetchTextWith(url: string, headers: Record<string, string>, timeoutMs = 12000): Promise<string> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: c.signal, headers });
    if (!res.ok) throw new Error(`http_${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

function balancedJson(html: string, marker: string): Record<string, unknown> | null {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  const j = html.indexOf('{', i + marker.length);
  if (j < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let k = j; k < html.length; k++) {
    const ch = html[k];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(j, k + 1)) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const num = (v: unknown): number => {
  const n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : Number(v);
  return Number.isFinite(n) ? n : 0;
};

export type InstagramProfile = {
  username: string;
  fullName: string;
  bio: string;
  followers: number;
  following: number;
  verified: boolean;
  privateAccount: boolean;
  profilePic: string;
  bioLinks: { title: string; url: string }[];
  url: string;
  fetchedAt: string;
  source: string;
};

export async function fetchInstagram(usernameRaw: string): Promise<InstagramProfile> {
  const username = usernameRaw.replace(/^@/, '').trim().toLowerCase();
  if (!/^[a-z0-9._]{2,30}$/.test(username)) throw new Error('invalid_username');
  const html = await fetchTextWith(`https://www.instagram.com/${encodeURIComponent(username)}/`, IG_HEADERS);
  const user = balancedJson(html, '"xig_user_by_username":');
  if (!user || typeof user.username !== 'string') throw new Error('instagram_not_found_or_blocked');
  const links = Array.isArray(user.bio_links)
    ? (user.bio_links as Record<string, unknown>[])
        .map((l) => ({ title: String(l.title || ''), url: String(l.url || '') }))
        .filter((l) => l.url)
        .slice(0, 5)
    : [];
  return {
    username: String(user.username),
    fullName: String(user.full_name || ''),
    bio: String(user.biography || ''),
    followers: num(user.follower_count),
    following: num(user.following_count),
    verified: user.is_verified === true,
    privateAccount: user.is_private === true,
    profilePic: String(user.profile_pic_url || ''),
    bioLinks: links,
    url: `https://www.instagram.com/${username}/`,
    fetchedAt: new Date().toISOString(),
    source: 'instagram.com public profile page (Relay data)',
  };
}

export type YoutubeVideo = {
  videoId: string;
  title: string;
  channel: string;
  viewsText: string;
  publishedText: string;
  durationText: string;
  url: string;
};

export async function fetchYoutubeSearch(query: string, max = 6): Promise<{
  query: string;
  videos: YoutubeVideo[];
  fetchedAt: string;
  source: string;
}> {
  const q = query.trim().slice(0, 80);
  if (!q) throw new Error('empty_query');
  const html = await fetchTextWith(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    YT_HEADERS,
  );
  const videos: YoutubeVideo[] = [];
  const seen = new Set<string>();
  // videoRenderer blocks in ytInitialData; parse each block's fields.
  for (const m of html.matchAll(/"videoRenderer":\{"videoId":"([\w-]{11})"/g)) {
    const videoId = m[1];
    if (seen.has(videoId)) continue;
    seen.add(videoId);
    const block = html.slice(m.index, m.index + 4000);
    const title = block.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1] || '';
    const channel = block.match(/"longBylineText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1] || '';
    const viewsText = block.match(/"viewCountText":\{"simpleText":"([^"]+)"/)?.[1] || '';
    const publishedText = block.match(/"publishedTimeText":\{"simpleText":"([^"]+)"/)?.[1] || '';
    const durationText = block.match(/"lengthText":\{"simpleText":"([^"]+)"/)?.[1] || '';
    if (!title) continue;
    videos.push({
      videoId,
      title: title.replace(/\\u0026/g, '&'),
      channel,
      viewsText,
      publishedText,
      durationText,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    });
    if (videos.length >= max) break;
  }
  if (!videos.length) throw new Error('youtube_blocked_or_no_results');
  return {
    query: q,
    videos,
    fetchedAt: new Date().toISOString(),
    source: 'youtube.com public search results',
  };
}

// ---- Nepal best post times (NPT, UTC+5:45) ----
// Guidance from 2026 Nepal posting research (Sprout Social Mar 2026
// and Buffer Sep 2026 via Khatapana; GoBrandIt Nepal guide: TikTok
// 8–11 PM peak, 1–2 PM also good). Windows are guidance, not a
// guarantee — the report labels them as such.

export type PostWindow = { label: string; labelNp: string; startHour: number; endHour: number };

export const NPT_WINDOWS: PostWindow[] = [
  { label: 'Morning scroll', labelNp: 'Bihana', startHour: 7, endHour: 9 },
  { label: 'Lunch break', labelNp: 'Diunso khana time', startHour: 12, endHour: 14 },
  { label: 'Afternoon strong (Tue–Thu best)', labelNp: 'Diunso pachhi', startHour: 14, endHour: 18 },
  { label: 'Evening prime', labelNp: 'Beluka prime time', startHour: 18, endHour: 21 },
  { label: 'Night peak', labelNp: 'Rati peak', startHour: 20, endHour: 23 },
];

export function nptNow(now = new Date()): { iso: string; hour: number; minute: number; dayName: string; text: string } {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  return {
    iso: now.toISOString(),
    hour,
    minute,
    dayName: String(parts.weekday || ''),
    text: `${parts.weekday} ${parts.day} ${parts.month}, ${parts.hour}:${parts.minute} NPT`,
  };
}

export function nextPostWindow(now = new Date()): {
  nowText: string;
  inWindowNow: PostWindow | null;
  next: PostWindow;
  nextStartsInMinutes: number;
  nextText: string;
  windows: PostWindow[];
  source: string;
} {
  const n = nptNow(now);
  const mins = n.hour * 60 + n.minute;
  const inWindowNow = NPT_WINDOWS.find((w) => mins >= w.startHour * 60 && mins < w.endHour * 60) || null;
  let next = NPT_WINDOWS.find((w) => w.startHour * 60 > mins);
  let nextStartsInMinutes: number;
  if (next) {
    nextStartsInMinutes = next.startHour * 60 - mins;
  } else {
    next = NPT_WINDOWS[0];
    nextStartsInMinutes = 24 * 60 - mins + next.startHour * 60;
  }
  const hh = Math.floor(nextStartsInMinutes / 60);
  const mm = nextStartsInMinutes % 60;
  return {
    nowText: n.text,
    inWindowNow,
    next,
    nextStartsInMinutes,
    nextText: inWindowNow
      ? `Post now — ${inWindowNow.label} (${inWindowNow.labelNp}) chalirako chha`
      : `Next best: ${next.label} — ${next.startHour}:00 NPT, in ${hh > 0 ? `${hh}h ` : ''}${mm}m`,
    windows: NPT_WINDOWS,
    source: 'Nepal posting research 2026 (Sprout Social / Buffer via Khatapana; GoBrandIt Nepal guide) — guidance, test with your own TikTok Analytics',
  };
}

// ---- Video viral maths (estimate from real numbers, labelled) ----

export function analyseVideo(v: VideoInfo): {
  engagementPct: number;
  likePct: number;
  commentPct: number;
  sharePct: number;
  savePct: number;
  viewsPerDay: number;
  ageDays: number;
  viralScore: number;
  viralLabel: string;
  fixes: string[];
  basis: string;
} {
  const plays = Math.max(v.plays, 1);
  const engagementPct = ((v.likes + v.comments + v.shares + v.saves + v.reposts) / plays) * 100;
  const likePct = (v.likes / plays) * 100;
  const commentPct = (v.comments / plays) * 100;
  const sharePct = (v.shares / plays) * 100;
  const savePct = (v.saves / plays) * 100;
  const ageDays = v.postedAt ? Math.max(0.04, (Date.now() - new Date(v.postedAt).getTime()) / 86400000) : 1;
  const viewsPerDay = v.plays / ageDays;
  // Transparent weighted estimate: engagement quality dominates,
  // saves+shares (strongest signals) count extra, velocity helps.
  const engPts = Math.min(40, engagementPct * 6);
  const saveSharePts = Math.min(25, (savePct + sharePct) * 12);
  const velocityPts = Math.min(20, (Math.log10(viewsPerDay + 1) / 5) * 20);
  const commentPts = Math.min(15, commentPct * 30);
  const viralScore = Math.round(Math.min(100, engPts + saveSharePts + velocityPts + commentPts));
  const viralLabel =
    viralScore >= 70 ? 'Viral chance high 🔥' :
    viralScore >= 50 ? 'Ramro chance — push garnus' :
    viralScore >= 30 ? 'Average — fix garnus' : 'Weak start — naya hook try garnus';
  const fixes: string[] = [];
  if (likePct < 3) fixes.push('Like rate low chha — first 2 seconds ma strong hook rakhnus (face + big text).');
  if (savePct < 0.5) fixes.push('Save rate low — video ma useful tip/list rakhnus, manchhe save garchhan.');
  if (sharePct < 0.3) fixes.push('Share low — last ma "sathilai pathau" bhannus, relatable Nepali moment rakhnus.');
  if (commentPct < 0.3) fixes.push('Comment low — caption ma question sodhnus, comment ko reply next video ma dinus.');
  if (v.durationSec > 60) fixes.push('Video lamo chha — 15–35 seconds ko tight cut try garnus.');
  if (!v.hashtags.length) fixes.push('Hashtag chhaina — tala ko copy pack use garnus.');
  if (!fixes.length) fixes.push('Sabai ramro chha — yahi style ma arko video banाउनus, best time ma post garnus.');
  return {
    engagementPct: Number(engagementPct.toFixed(2)),
    likePct: Number(likePct.toFixed(2)),
    commentPct: Number(commentPct.toFixed(2)),
    sharePct: Number(sharePct.toFixed(2)),
    savePct: Number(savePct.toFixed(2)),
    viewsPerDay: Math.round(viewsPerDay),
    ageDays: Number(ageDays.toFixed(1)),
    viralScore,
    viralLabel,
    fixes,
    basis: 'Estimate from this video’s real public numbers (engagement, saves+shares, comments, views/day). Not a guarantee.',
  };
}

// ---- Profile extra insights ----

export function profileInsights(p: Profile): {
  avgLikes: number;
  engagementPct: number;
  likesPerFollower: number;
  followerRatio: number;
  videosPerMonth: number;
  level: string;
  levelNp: string;
} {
  const avgLikes = p.videos > 0 ? p.likes / p.videos : 0;
  const engagementPct = p.followers > 0 ? (avgLikes / p.followers) * 100 : 0;
  const months = Math.max(1, p.accountAgeDays / 30.44);
  const level =
    p.followers >= 1000000 ? 'Nepal star level' :
    p.followers >= 100000 ? 'Big creator' :
    p.followers >= 10000 ? 'Growing creator' :
    p.followers >= 1000 ? 'Rising creator' : 'New creator — growth time';
  const levelNp =
    p.followers >= 1000000 ? 'Star level pugyo' :
    p.followers >= 100000 ? 'Thulo creator' :
    p.followers >= 10000 ? 'Badhirako creator' :
    p.followers >= 1000 ? 'Uthirako creator' : 'Naya creator — badhne time';
  return {
    avgLikes: Math.round(avgLikes),
    engagementPct: Number(engagementPct.toFixed(2)),
    likesPerFollower: p.followers > 0 ? Number((p.likes / p.followers).toFixed(2)) : 0,
    followerRatio: p.following > 0 ? Number((p.followers / p.following).toFixed(2)) : 0,
    videosPerMonth: Number((p.videos / months).toFixed(1)),
    level,
    levelNp,
  };
}

// ---- Copy packs: hashtags, caption, hooks ----

export function copyPack(p: Profile, v: VideoInfo | null): {
  hashtags: string;
  caption: string;
  hooks: string[];
  note: string;
} {
  const broad = ['#nepal', '#tiktoknepal', '#nepali', '#fyp', '#foryou', '#viral'];
  const fromVideo = (v?.hashtags || []).map((h) => `#${h.toLowerCase()}`);
  const cats = (v?.categories || [])
    .flatMap((c) => c.toLowerCase().split(/[^a-z]+/))
    .filter((w) => w.length > 3)
    .slice(0, 3)
    .map((w) => `#${w}`);
  const niche = Array.from(new Set([...fromVideo, ...cats])).slice(0, 5);
  const tags = Array.from(new Set([...niche, ...broad])).slice(0, 10);
  const topic = v?.categories?.[0] || 'yo video';
  const hooks = [
    `POV: Nepal ma ${topic} — last samma hernus 👀`,
    `Yo galti nagarnus! ${topic} ko sahi tarika`,
    `3 seconds ma bujhnus — ${topic} Nepali style`,
  ];
  const caption = `${hooks[0]}\nSathilai pathaunus, save garnus 🙏\n${tags.join(' ')}`;
  return {
    hashtags: tags.join(' '),
    caption,
    hooks,
    note: 'Hashtags: video bata + Nepal broad pack. Afno sahar ko hashtag thapnus (jastai #kathmandu #pokhara).',
  };
}
