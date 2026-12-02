# TikFlow — Vercel-ready

Free, no sign-up, no password. Check any TikTok account, check one video,
compare two creators, follow creators to get followed back (with a real
verify), and see who is LIVE in Nepal — all from real public TikTok numbers.

## 🔥 Viral Radar Nepal — the hero feature

One tap on Home (type a TikTok @, paste a video link, or tap a Nepal
top-creator chip) returns one detailed report for Nepali creators:
profile detail (account age, shop seller, LIVE now, avg likes,
engagement), TikFlow Score with breakdown, video deep-check (rates,
views/day, viral chance estimate + fixes), Nepal LIVE rank today,
Instagram same-@ profile, YouTube Nepal viral songs, best post time
in Nepal time with a live countdown, copy-ready caption + hashtags,
hook ideas in Roman Nepali + English, and a share/challenge card.
Full plan: `docs/VIRAL-RADAR-PLAN.md`.

Extraction specs for TikTok, Instagram and YouTube are ported from
[api-anything](https://github.com/goodnight000/api-anything) (MIT
license) — its tier-1 public-page reads, verified live 2026-12-02.
Every source is isolated and labelled; a blocked source shows its
own error and never invents data.

**TikFlow is not affiliated with TikTok or ByteDance.**

## What works — and what does not

| Feature | Status |
|---|---|
| Analyse a public TikTok profile | Works — reads the public profile page on tiktok.com |
| TikFlow Score + suggestions | Works — calculated only from the real fetched numbers, labelled as an estimate |
| Check one video | Works — reads the video's own public page (TikTokApi `Video.info` page method) |
| Compare two creators | Works — two live profile reads |
| Nepal LIVE daily board | Works — top 10 from TikTools (tik.tools) when `TIKTOOLS_API_KEY` is set, otherwise top 10 from toktokdata.live public daily board, plus board totals from its own page data |
| Live check for one creator | Works when `TIKTOOLS_API_KEY` is set — `GET /api/live-check?username=@name` says if they are live now; without the key it honestly says the key is needed |
| Follow board + Verify | Works — board from the Nepal LIVE list; Verify re-reads your real follower count and shows the change since you joined |
| Saved accounts | Works — saved on your device (localStorage) in V1 |

**Not included, on purpose:** no accounts, no login, no payments, no
guaranteed followers, no trending / search / hashtag video lists, no creator
full video list. Those need a live browser session (`ms_token` + Playwright)
and TikTok blocks them from servers — they returned empty in testing, so
they are not faked here. Euler Stream is not used — its saved key was
401 invalid.

If a fetch fails, the API returns `{ available: false, error: "…" }` and the
UI says "Couldn't fetch right now, try again" — never invented numbers.

## Deploy to Vercel — 10 minutes, free Hobby tier

### Option 1: GitHub import (recommended)

1. Create a free account at https://vercel.com — sign in with GitHub.
2. Put this folder in a GitHub repo (or upload it), e.g. `tikflow`.
3. In Vercel, click **Add New → Project**, pick the repo, click **Deploy**.
   No build settings to change — Vercel detects Next.js.
   No environment variables are required for V1, but set the optional
   `TIKTOOLS_API_KEY` (see Environment variables below) if you want the
   Nepal LIVE board and the live check to use the TikTools API.
4. Vercel gives you a link like `https://tikflow.vercel.app`. That is your
   live site. Share it.

### Option 2: Vercel CLI

```bash
npm i -g vercel
cd tikflow-vercel
vercel
# answer the prompts, then:
vercel --prod
```

### Option 3: Vercel Drop (static only — not recommended for this app)

Vercel Drop takes a static site. TikFlow V1 needs server API routes
(`/api/profile`, `/api/video`, `/api/nepal-live`, …) to fetch TikTok live,
so a static drop would lose the live checks. Use Option 1 or 2 instead.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # must pass before you deploy
npm start
```

## Environment variables

None are required for V1. See `.env.example` for the optional ones:

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` —
  optional only. If you want the Follow board shared across devices, create
  a free Supabase project, run `supabase/schema.sql` in its SQL Editor, and
  set these three in Vercel → Project → Settings → Environment Variables.
  Without them V1 still works, using localStorage.
- `TIKTOOLS_API_KEY` — optional, server-only. Set it in Vercel → Project →
  Settings → Environment Variables, never in code or git. With it set, the
  Nepal LIVE board (`/api/nepal-live`) reads the TikTools daily leaderboard
  for Nepal first and falls back to the toktokdata.live board if the call
  fails, and `/api/live-check` can say if one creator is live now. The key
  connected on 2026-11-29 is Sandbox tier: 20 requests a minute, 5,000 a
  day, and the evaluation ends 2026-12-05 — after that it stops working
  until a paid plan is added at tik.tools/pricing. Profile lookups need
  the Pro plan, so they are not used — profile checks keep reading the
  public tiktok.com page. Without this key V1 still works, using the
  toktokdata.live board for LIVE.
- `TIKFLOW_API_KEY` — optional shared secret. Leave empty for V1.
- `CACHE_TTL_PROFILE`, `CACHE_TTL_VIDEO`, `CACHE_TTL_LIVE` — optional,
  seconds. Defaults are in `lib/tiktok.ts`.

Never put a TikTok password, an `ms_token`, or any API key in the code or
in chat. There is no TikTok API key in this project.

## API routes (server-side, cached, rate-limited, 12s timeouts)

- `GET /api/radar?username=@tiktok` or `GET /api/radar?url=<video link>` — Viral Radar full report
- `GET /api/profile?username=@tiktok`
- `GET /api/video?url=https://www.tiktok.com/@name/video/123…`
- `GET /api/compare?a=@tiktok&b=@khaby.lame`
- `GET /api/nepal-live`
- `GET /api/live-check?username=@name`
- `GET /api/follow-board` and `POST /api/follow-board` `{ username }`
- `GET /api/verify?username=@name&before=123`

## How the data is fetched

- Profile: `https://www.tiktok.com/@username`, parsed from the page's own
  `__UNIVERSAL_DATA_FOR_REHYDRATION__` data (`webapp.user-detail`,
  `statsV2` — the precise counts).
- Video: the video's own public page, same method as davidteather
  TikTok-Api `Video.info()`. No signed `/api/*` calls.
- Nepal LIVE: with `TIKTOOLS_API_KEY` set, `GET https://api.tik.tools/webcast/leaderboard?region=NP`
  with the key in the `x-api-key` header — top 10 unmasked entries, board
  total and live count from the response, masked entries skipped. Without
  the key, or if that call fails, `https://toktokdata.live/rankings/np/daily`,
  top 10 cards plus the board totals from the page's own FAQ data (99 creators,
  LIVE count, period end). Source and observed time are returned with
  every response.
- Live check: with `TIKTOOLS_API_KEY` set, `GET https://api.tik.tools/webcast/live_status?unique_id=<username>`
  with the key in the `x-api-key` header. Note the query param must be
  `unique_id` — `uniqueId` returns HTTP 400 "Missing unique_id".

## Files

```
app/page.tsx            — the whole app (Home / Follow / LIVE / Compare / Saved)
app/layout.tsx          — title + description
app/globals.css         — black TikTok-style UI, big buttons, animations
app/api/*/route.ts      — server API routes
lib/tiktok.ts           — TikTok + toktokdata.live fetching, score, cache, rate limit
supabase/schema.sql     — optional Supabase tables (new tables only)
```
