# Somnara — Sleep Quality Journal & Pattern Analysis

A dark, glassmorphic sleep journal that turns nightly check-ins into weekly
patterns, an interactive neon trend chart, and habit correlation insights.

- **Nightly entry form** — bedtime / wake / quality / readiness / onset latency /
  wakeups / 8 pre-sleep habits / notes.
- **Weekly summaries** — navigable week-by-week quality, duration, and bedtime
  drift with week-over-week deltas and a 7-day rhythm strip.
- **Neon trend chart** — cubic-spline SVG curve across quality, duration,
  readiness, and latency over 7D / 14D / 30D / All.
- **Correlation highlights** — measured quality deltas for each pre-sleep habit
  plus two circadian timing rules (lights-out before 11 PM, 7h 15m+ window).
  Selecting a card highlights matching nights on the chart and filters the
  journal archive.
- **Journal archive** — search across notes, dates, and habit tags, quality-tier
  filtering, inline edit / delete, and CSV export.
- **Google Sign-In + Cloud Firestore** — entries are private to each user via
  per-user security rules, with a local-only demo portal for unauthenticated
  visitors.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Firebase Auth + Firestore ·
Lucide icons.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

The app needs a Firebase web config to boot. Provide it via one of two paths:

**Option 1 — local config file** (recommended for development)

```bash
cp firebase-config.example.json firebase-config.local.json
# edit firebase-config.local.json with your Firebase web app values
npm run dev
```

`firebase-config.local.json` is gitignored so personal keys never land in
source control.

**Option 2 — environment variable** (recommended for CI / hosting)

```bash
echo 'VITE_FIREBASE_CONFIG={"projectId":"...","apiKey":"...", ...}' > .env.local
npm run dev
```

In Vercel, set `VITE_FIREBASE_CONFIG` in **Project Settings →
Environment Variables** with the same JSON stringified onto one line.

## Build for production

```bash
npm run build    # outputs to dist/
npm run preview  # serve the built bundle locally
```

## Deploy

The repo includes a `firebase.json` configured for Firebase Hosting. From the
project root:

```bash
npm run build
firebase deploy --only hosting
```

## Tests

```bash
npm test         # vitest smoke tests for the analytics engine
```

## Project layout

```
src/
  components/        UI sections (Landing, EntryForm, WeeklySummary, TrendChart, …)
  data/              Seeded 21-night journal used by the demo portal
  lib/               Firebase initialization
  services/          Firestore CRUD, sanitization, profile bootstrap
  types/             SleepEntry, WeeklySummary, CorrelationInsight types
  utils/             Pure analytics: weekly summaries + correlation math
  App.tsx            Surface router + auth state + entry lifecycle
  main.tsx           React root + ErrorBoundary
firestore.rules      Per-user security rules + schema validation
firebase.json        Firebase Hosting config
```
