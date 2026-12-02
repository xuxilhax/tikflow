# TikFlow Viral Radar — Plan (2026-12-02)

## Hero feature (one, instantly clickable)
**Viral Radar Nepal — 1 tap, full report.**
Home hero: one big box (paste TikTok @ or video link) + tap-chips for
today's Nepal top creators (no typing needed). One tap returns one
detailed report. Simple words on top, full detail below. Made for
Nepali TikTok users: big buttons, Roman Nepali + simple English,
works for first-time and older users.

## Why this can spread
- Every report ends with a share card + "Challenge a friend" compare
  link (WhatsApp / TikTok share, copy text). People share their score.
- LIVE strip: "LIVE in Nepal now" with today's top creators — tap a
  name, get their report instantly.
- Copy-ready caption + hashtags + best post time (Nepal time) with a
  live countdown — useful every day, not once.

## Data sources — real only, each labelled with source + time
Verified live 2026-12-02 before building:
1. **TikTok profile** — public profile page JSON
   (`__UNIVERSAL_DATA_FOR_REHYDRATION__`, statsV2 exact counts).
   Method matches api-anything `tiktok.getProfile` (MIT, verified
   tier-1: @tiktok 97,321,953 followers; @sajinatamang.1 25,379).
   Fields: userId, nickname, bio, verified, private, account age
   (createTime), language, shop seller, LIVE roomId, followers,
   following, likes, videos, liked count, friend count.
2. **TikTok video** — public video page JSON (api-anything
   `tiktok.getVideo`, verified: 3,472 plays / 52 likes / 6 comments /
   3 shares / 30 saves on the test video). Fields: plays, likes,
   comments, shares, saves, reposts, caption, hashtags, sound +
   music author, cover, duration, size, categories
   (diversificationLabels), location, AI/ad flags, duet/stitch,
   author snapshot stats.
3. **Nepal LIVE board** — TikTools API (Sandbox, ends 2026-12-05)
   first, toktokdata.live fallback. Verified 2026-12-02: 99 creators,
   #1 @sajinatamang.1 (364,470 pts). Creator's own rank + LIVE status
   when present; masked Sandbox rows are skipped, never invented.
4. **Instagram same handle** — public profile Relay data
   (api-anything `instagram.getProfile` spec headers; verified).
   Labelled "same @ name on Instagram" — never claimed same person.
5. **YouTube Nepal viral** — public search results page parse
   (verified: 18 results for "nepali viral song"). Shown only when
   the live fetch succeeds; on failure the section says so.
6. **Best post time (Nepal)** — research-based NPT windows
   (Sprout Social Mar 2026 / Buffer Sep 2026 via Khatapana;
   GoBrandIt Nepal guide: TikTok 8–11 PM peak, 1–2 PM also good).
   Labelled as guidance, with live NPT countdown to the next window.

api-anything (github.com/goodnight000/api-anything, MIT) is used as
the extraction reference: its tier-1 site specs for TikTok,
Instagram and YouTube were ported into TikFlow server code (Vercel
serverless cannot run its Node ≥22.13 browser tiers). No CAPTCHA
bypass, no login, no passwords, no signed TikTok /api/* endpoints.

## Report sections
1. Profile card + TikFlow Score (formula shown, from real numbers)
2. Video deep-check (when a video link is pasted): rates, views/day,
   viral chance (labelled estimate) + exact fixes in simple words
3. Nepal LIVE: your rank today, LIVE now?, top 10 board
4. Instagram same handle (if public)
5. YouTube: Nepal viral songs now (if fetch succeeds)
6. Post now plan: next best NPT time + countdown, copy caption,
   copy hashtags, 3 hook ideas (Roman Nepali + English)
7. Share: copy score text, WhatsApp share, challenge-a-friend

## Honest limits
- No profile video list (TikTok signs those requests) — video
  detail needs a video link.
- Scores/viral chance are estimates from real numbers, labelled.
- TikTools Sandbox ends 2026-12-05; after that LIVE falls back to
  toktokdata.live until a paid key is added in Vercel env vars.
- One source failing never kills the report; each section shows
  its own status.

## Build order
1. Expand lib/tiktok.ts extraction (all fields above)
2. lib/radar.ts: Instagram, YouTube, NPT times, viral maths, packs
3. /api/radar aggregator with per-source isolation + caching
4. Home hero = Viral Radar (tap chips, report, share)
5. Local build + live curl tests vs api-anything numbers
6. Push to GitHub xuxilhax/tikflow; Vercel import deploy;
   add TIKTOOLS_API_KEY in Vercel settings (owner pastes once)
