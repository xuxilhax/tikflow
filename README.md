# TikFlow V1 — Vercel-ready

Free, no sign-up, no password. Check any TikTok account, check one video,
compare two creators, follow creators to get followed back (with a real
verify), and see who is LIVE in Nepal — all from real public TikTok numbers.

**TikFlow is not affiliated with TikTok or ByteDance.**

## What works — and what does not

| Feature | Status |
|---|---|
| Analyse a public TikTok profile | Works — reads the public profile page on tiktok.com |
| TikFlow Score + suggestions | Works — calculated only from the real fetched numbers, labelled as an estimate |
| Check one video | Works — reads the video's own public page (TikTokApi `Video.info` page method) |
| Compare two creators | Works — two live profile reads |
| Nepal LIVE daily board | Works — top 10 from toktokdata.live public daily board, plus board totals from its own page data |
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
   No environment variables are needed for V1.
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
- `TIKFLOW_API_KEY` — optional shared secret. Leave empty for V1.
- `CACHE_TTL_PROFILE`, `CACHE_TTL_VIDEO`, `CACHE_TTL_LIVE` — optional,
  seconds. Defaults are in `lib/tiktok.ts`.

Never put a TikTok password, an `ms_token`, or any API key in the code or
in chat. There is no TikTok API key in this project.

## API routes (server-side, cached, rate-limited, 12s timeouts)

- `GET /api/profile?username=@tiktok`
- `GET /api/video?url=https://www.tiktok.com/@name/video/123…`
- `GET /api/compare?a=@tiktok&b=@khaby.lame`
- `GET /api/nepal-live`
- `GET /api/follow-board` and `POST /api/follow-board` `{ username }`
- `GET /api/verify?username=@name&before=123`

## How the data is fetched

- Profile: `https://www.tiktok.com/@username`, parsed from the page's own
  `__UNIVERSAL_DATA_FOR_REHYDRATION__` data (`webapp.user-detail`,
  `statsV2` — the precise counts).
- Video: the video's own public page, same method as davidteather
  TikTok-Api `Video.info()`. No signed `/api/*` calls.
- Nepal LIVE: `https://toktokdata.live/rankings/np/daily`, top 10 cards
  plus the board totals from the page's own FAQ data (99 creators,
  LIVE count, period end). Source and observed time are returned with
  every response.

## Files

```
app/page.tsx            — the whole app (Home / Follow / LIVE / Compare / Saved)
app/layout.tsx          — title + description
app/globals.css         — black TikTok-style UI, big buttons, animations
app/api/*/route.ts      — server API routes
lib/tiktok.ts           — TikTok + toktokdata.live fetching, score, cache, rate limit
supabase/schema.sql     — optional Supabase tables (new tables only)
```
