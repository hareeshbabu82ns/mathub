# MathHub

Fun math practice for kids — quick tests, mini math games, brain puzzles and
grown-up–written tests — now a single **Next.js** app backed by **MongoDB**.

> The previous Vite + Express + SQLite app lives in `legacy2/` (git-ignored) for reference.

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router, standalone output), React 19 |
| Styling | Tailwind CSS v4 (CSS-first config in `src/app/globals.css`) |
| Data | MongoDB 8 via Prisma 6 (Prisma 7 has no MongoDB support yet) |
| Client state | TanStack Query, axios |
| Charts | Recharts |
| Offline | Web app manifest + service worker (`public/sw.js`) |

## Features

- **Kids profiles**: avatar, colour theme, grade (K–8). Difficulty everywhere scales with grade.
- **Mini games** (11), **quick tests** by preset, **generated arithmetic tests**, **Sudoku** with multi-slot auto-save.
- **Manual tests by grown-ups**: bulk-paste text questions, auto-generate, multiple choice.
- **Picture questions**: paste a screenshot or photo (Ctrl/⌘+V) anywhere in the test editor to create a
  picture question, paste/drop onto a question to attach one, or pick a file (camera on tablets).
  Images are downscaled in the browser (max 1280px, WebP) and stored in MongoDB.
- **Progress dashboard** (Grown-ups → Progress): per-kid accuracy trend, daily activity, accuracy by skill
  (addition, subtraction, …), answer speed, weekly rhythm, streak, most-missed questions, tests and games
  breakdown, period-over-period deltas, plain-language insights, and a data-table view.
  Mini-game rounds are now recorded on the server too.
- **Grown-ups PIN**: first visit creates a 4–8 digit PIN (bcrypt hash in Mongo). Unlock lasts 12 h per
  device (signed httpOnly cookie); changing the PIN signs out every device; 5 wrong tries → 60 s lockout.
  Protects manual tests, images, editing/deleting kids, deleting results and the progress API.
- **Letter tracing** (✏️ Write tab) for English capitals and small letters, Telugu (achulu + hallulu) and Hindi
  (swar + vyanjan) on **2-line or 4-line** paper. An animated demo walks each stroke with numbered start dots and arrows;
  spoken instructions use the device's voice (Telugu/Hindi when available, else English names). Ink turns **red** outside
  the tracing lane (with a buzz); accuracy gives 0–3 stars and is tracked per letter. Lane width is set per kid.
- **Daily writing pages**: parents design worksheets (date, kid or everyone, script, 2/4 lines, rows of letters/words in
  trace or copy mode). When there's no page for the day, an automatic page is built from the kid's tricky letters. Kids
  write with a finger or stylus (red ink outside dotted letters), finished pages are saved as images, and any page can be
  printed or saved as a PDF.
- **Letter path editor** (Grown-ups → Writing → Letter paths): drag, add or freehand-draw strokes, mark sharp corners,
  reorder or reverse strokes, write per-stroke instructions, nudge or scale the font glyph, and try the letter live.
  Works for built-in letters (reset any time) and new custom letters. English strokes are hand-authored; Telugu/Hindi
  starter strokes are traced automatically from the font (glyph thinning), so parents can match the school's stroke order.
- **Installable PWA** that keeps games and cached tests working offline (guest mode when the server is unreachable).

## Getting started (development)

```bash
cp .env.example .env              # then set AUTH_SECRET
```

```bash
npm run mongo:dev                 # MongoDB 8 replica set on localhost:27017
```

```bash
npm install                       # also runs `prisma generate`
```

```bash
npm run db:push                   # create collections & indexes
```

```bash
npm run dev                       # http://localhost:3000
```

Prisma needs MongoDB to run as a **replica set**; the compose files take care of that.
`DATABASE_URL` for local dev: `mongodb://localhost:27017/mathub?replicaSet=rs0&directConnection=true`.

## Production (Docker)

```bash
AUTH_SECRET=$(openssl rand -hex 32) docker compose up -d --build
```

This starts MongoDB (replica set, persisted in the `mongo-data` volume) and the app on port 3000.
The container runs `prisma db push` on start to keep indexes in sync (set `SKIP_DB_PUSH=1` to skip).
If you serve it over plain HTTP on your LAN, also set `INSECURE_COOKIES=1` so the grown-ups session cookie works.

CI (`.github/workflows/ci.yml`) lints, typechecks and builds, then pushes a multi-arch image to
`ghcr.io/<owner>/mathub`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint / `tsc --noEmit` |
| `npm run db:push` | Sync Prisma schema → MongoDB indexes |
| `npm run db:studio` | Prisma Studio |
| `npm run mongo:dev` | Start the dev MongoDB container |

## Project layout

```
prisma/schema.prisma      MongoDB models (Test, Profile, GamePlay, CustomTest, Image, TestSetting, PushSubscription, AppSetting)
src/app/                  Next.js routes: (kid)/… pages, api/… route handlers, layout, manifest
src/screens/              Screen components (ported from the SPA's pages/)
src/components/           kid UI kit, quiz flow, progress dashboard, sudoku
src/games/                Mini-game registry + games (see src/games/README.md)
src/lib/                  Domain logic (grades, arithmetic, presets), router shim, images, sfx, speech
src/lib/tracing/          Letter data + tracing engine (strokes, font fit, skeleton, lane mask, page layout)
src/components/writing/   TraceBoard, WritingPad, rulings, Writing tab
src/server/               Server-only: Prisma client, auth (PIN), request helpers, progress metrics
public/sw.js              Service worker
```

`src/lib/router.tsx` is a small react-router–compatible layer over `next/navigation`, so the ported
screens keep using `<Link to>`, `useNavigate()` and `useSearchParams()` unchanged.

## API

All under `/api` (same shapes as the old Express server, ids are uuid strings):
`tests`, `profiles`, `custom-tests`, `test-settings`, `push-notifications`, plus new
`images`, `game-plays`, `progress`, `auth/{status,unlock,lock,pin}`, `tracing/letters`,
`writing/{pages,today,attempts,stars}` and `health`.
