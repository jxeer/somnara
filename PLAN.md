# Somnara — Sleep Quality Journal & Pattern Analysis

> Project context for resuming work. Last updated at end of session on **2026-03-06** (after the GitHub secret-exposure remediation).

## What it is

Dark + light themed, glassmorphic React SPA that turns nightly sleep logs
into weekly patterns, an interactive neon trend chart, and habit
correlation insights. Backed by Google Sign-In + per-user Cloud
Firestore entries. Installable as a PWA. 100% client-side, no backend
server.

## Current state — production-ready

- **Repo:** `git@github.com:jxeer/somnara.git`
- **Version:** `1.1.0` (in `package.json` + footer)
- **CI:** GitHub Actions runs lint + secret-scan + test + build on every push
- **Hosting:** Vercel (auto-deploys from `main`)
- **Tests:** 28/28 vitest cases pass
- **Typecheck:** clean
- **Bundle:** 96 KB gzipped app chunk + 170 KB gzipped firebase chunk
- **Firebase project:** `gen-lang-client-0722733263`

## Stack

React 19 · TypeScript · Vite · Tailwind v4 · Firebase Auth + Firestore ·
Lucide icons · Vitest.

---

## ✅ Done (chronological)

### Cleanup & foundation
- [x] Pruned unused deps (`@google/genai`, `express`, `dotenv`, `tsx`, `motion`, etc.)
- [x] Rewrote `README.md` as a real Somnara project README
- [x] Cleaned stale `.env.example` and `metadata.json`
- [x] Fixed `package.json` `clean` script (removed `server.js` reference)
- [x] Added `firebase.json` for Firebase Hosting
- [x] Added 15 vitest smoke tests for `sleepAnalytics`

### Configuration & hosting
- [x] Made Firebase config env-driven (`VITE_FIREBASE_CONFIG` / `firebase-config.local.json`)
- [x] Deleted committed `firebase-applet-config.json` (gitignored `firebase-config.local.json` for local dev)
- [x] Added `firebase-config.example.json` template
- [x] Wired Vercel `VITE_FIREBASE_CONFIG` env var with the JSON config

### Settings + targetHours
- [x] `SettingsPanel` modal (displayName, targetHours, targetBedtime, photoURL)
- [x] `targetHours` drives chart duration target line + label
- [x] `updateUserProfile` service with payload validation
- [x] Settings trigger added to portal top bar

### Mobile responsiveness
- [x] `SleepTrendChart` SVG fully fluid (no min-width wrapper)
- [x] `SleepLogTable`: responsive table (md+) + card list (mobile)
- [x] Tightened spacing on the 7-day rhythm strip

### PWA
- [x] `manifest.webmanifest` + 192/512 PNG icons rendered from `icon.svg`
- [x] `sw.js` with cache-first assets + network-first navigations
- [x] Service worker registered in prod only
- [x] `index.html`: theme-color, apple-mobile-web-app, apple touch icon

### Build / chunk splitting
- [x] `vite.config.ts` `manualChunks` splits firebase / react-vendor / icons

### Reminders, heatmap, CSV, streaks
- [x] `reminders.ts`: Notifications-API scheduler with day-of-week selection,
  contextual copy (skips if already logged tonight), localStorage persistence,
  streak-at-risk variant
- [x] `CalendarHeatmap` component (26-week SVG quality grid, hover inspector,
  click-to-edit)
- [x] `csvImport.ts`: RFC-4180-style CSV parser + per-row error reporting
- [x] `streaks.ts`: current + longest consecutive-night streaks
- [x] All surfaced in App.tsx + wired into UI

### Accessibility
- [x] Skip-to-main-content link
- [x] `SettingsPanel`: focus trap + Tab cycling + autofocus + restore focus
- [x] `SleepTrendChart`: arrow keys move active data point, Home/End jump, Enter opens entry

### Lighthouse
- [x] Hero image: `loading="lazy"` + `decoding="async"`
- [x] Fonts: `preload` Google Fonts stylesheet

### High-leverage + medium-leverage round
- [x] First-run onboarding (4-step dialog with localStorage dismissal)
- [x] PWA install prompt banner (`beforeinstallprompt` + dismissible)
- [x] GitHub Actions CI (lint + secret-scan + test + build + artifact upload)
- [x] Heatmap cells clickable / Enter-to-open
- [x] Reminder copy: "streak at risk" variant
- [x] App version in footer
- [x] JSON backup / restore (`somnara-backup-v1` envelope)
- [x] Custom date range picker on chart
- [x] `targetBedtime` profile field + Firestore rules update
- [x] PWA quick actions: `Log Sleep` + `This Week` deep-links

### Theme toggle (option B — CSS variables)
- [x] `src/lib/theme.tsx`: ThemeProvider context, localStorage, system preference fallback
- [x] `src/components/ThemeToggle.tsx`: sun/moon button in both top bars
- [x] Full design-token system in `src/index.css` (`:root` light, `.dark` overrides)
- [x] All components migrated from hardcoded colors to CSS variables
- [x] SleepTrendChart SVG colors (gradient stops, glow filter, target line, node fills) themed
- [x] CalendarHeatmap cells, quality-tier colors themed
- [x] SomnaraLogo gradients themed
- [x] `index.html` body color controlled by CSS (no more static `class="dark"`)

### Security remediation (this session)
- [x] Scrubbed `firebase-applet-config.json` from all git history via `git-filter-repo`
- [x] Force-pushed rewritten history to GitHub
- [x] Working repo reset to rewritten remote (`542c64c`)
- [x] `scripts/scan-secrets.sh` + `.husky/pre-commit` hook
- [x] `core.hooksPath = .husky`
- [x] `npm run scan-secrets` script (works for staged or `--all`)
- [x] CI secret-scan step before lint/build
- [x] Verified hook fires (test commit with fake `AIza…` was aborted)

---

## ⚠️ Action required (manual, can't be scripted)

1. **Rotate the Firebase Web API key** in https://console.firebase.google.com/project/gen-lang-client-0722733263/settings/apikeys
   - Disable the existing key starting with `AIzaSyC0J3PuJ5Aih1KvFNGATFvFspoaFAkOCrA`
   - Create a new web-API key, name it `somnara-v2`
   - Update `firebase-config.local.json` (line 4, `apiKey` field) with the new value
   - Update `VITE_FIREBASE_CONFIG` in Vercel dashboard with the new JSON
   - Trigger a Vercel redeploy so the new env var takes effect

2. **Dismiss the GitHub security alert** at https://github.com/jxeer/somnara/security/advisories after the force-push has propagated. GitHub usually auto-resolves within an hour of a rewritten history, but you may need to click "Mark as resolved" manually.

---

## 📋 Left to do (prioritized)

### High leverage
- [ ] After key rotation, run `npm run dev` and sign in to confirm everything still works end-to-end
- [ ] Add GitHub branch protection on `main` requiring the CI check to pass
- [ ] Add a pre-push hook in addition to pre-commit (defense in depth)

### Medium leverage
- [ ] **JSON restore UX** — currently uses `window.alert`; replace with a proper toast/inline result so it doesn't block the UI
- [ ] **Custom range inputs** — currently no keyboard nav between From/To
- [ ] **CSV import error UX** — same as above; surface skipped rows in a toast/dialog instead of alert
- [ ] **Weekly rhythm strip polish on narrow screens** — bars compress well but the day labels can overlap on phones
- [ ] **Hero gradient bar colors** — WeeklySummary's rhythm bars use Tailwind's built-in `from-cyan-500/80` etc. which works in both themes but is unoptimized for light mode. Replace with CSS-var-driven gradients for consistency

### Polish / nice-to-have
- [ ] Light-theme PWA splash (`manifest-light.json` swap on `<html>` class)
- [ ] i18n (currently all English)
- [ ] `targetHours` is numeric; consider adding "recommended for your age group" hint
- [ ] Settings panel: timezone selector (currently inferred from device)
- [ ] End-to-end smoke tests via Playwright
- [ ] Export the journal as PDF (sharing-friendly)

### Deferred (need backend)
- AI-generated weekly summaries (the original `GEMINI_API_KEY` path that was removed in initial cleanup)
- Email digests
- Cross-device push notifications (FCM would work, but server-side scheduling needs a cron)
- Wearable auto-import (Oura, Apple Health, Fitbit)

---

## 📁 Key files

| Concern | Path |
|---|---|
| App shell, routing, auth state | `src/App.tsx` |
| Firebase init (env-driven config) | `src/lib/firebase.ts` |
| Theme provider | `src/lib/theme.tsx` |
| Theme tokens | `src/index.css` |
| Firestore rules | `firestore.rules` |
| Hosting config | `firebase.json` |
| Env template | `firebase-config.example.json` |
| Local-only config (gitignored) | `firebase-config.local.json` |
| Tests | `src/utils/__tests__/sleepAnalytics.test.ts` |
| Secret scanner | `scripts/scan-secrets.sh` |
| Pre-commit hook | `.husky/pre-commit` |
| CI | `.github/workflows/ci.yml` |

## NPM scripts

```bash
npm run dev              # vite dev server on :3000
npm run build            # production build to dist/
npm run preview          # serve the built bundle
npm run lint             # tsc --noEmit
npm run test             # vitest run (28 tests)
npm run scan-secrets     # staged scan (used by pre-commit hook)
npm run scan-secrets -- --all   # full working tree scan
```
