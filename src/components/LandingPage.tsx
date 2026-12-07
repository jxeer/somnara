import React, { useState } from 'react';
import { ArrowRight, BarChart3, CalendarRange, MoonStar, ShieldCheck } from 'lucide-react';
import { SomnaraLogo } from './SomnaraLogo';
import { ThemeToggle } from './ThemeToggle';

interface LandingPageProps {
  onSignIn: () => void;
  onEnterDemo: () => void;
  authBusy: boolean;
  authError: string | null;
}

const HERO_IMAGE_PATH = '/src/assets/images/somnara_hero_wave_1796603794540.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignIn,
  onEnterDemo,
  authBusy,
  authError,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen ambient-mesh text-[color:var(--text-primary)] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[color:var(--border-subtle)] bg-[#060914]/75 backdrop-blur-xl">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#hero" aria-label="Somnara Home" className="shrink-0">
            <SomnaraLogo size="md" />
          </a>

          <nav
            aria-label="Landing page navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[color:var(--text-muted)]"
          >
            <a
              href="#capabilities"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#pattern-proof"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Pattern Engine
            </a>
            <a
              href="#privacy"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Cloud Sync
            </a>
            <button
              type="button"
              onClick={onEnterDemo}
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Demo Portal
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="neon-cta px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {authBusy ? 'Signing In...' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-20">
        {/* Hero Split */}
        <section id="hero" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[color:var(--accent-cyan)]">
              Sleep Quality Journal · Weekly Pattern Analysis
            </p>
            <h1
              className="mt-3 font-display font-semibold tracking-tight text-[color:var(--text-primary)] leading-[1.08]"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.6rem)',
                textWrap: 'balance',
              }}
            >
              Turn nightly sleep logs into clear weekly patterns.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[color:var(--text-muted)] leading-relaxed max-w-xl">
              Somnara pairs a 20-second nightly check-in with automatic weekly summaries, circadian trend curves, and habit correlation math—synced privately to your account.
            </p>

            {authError && (
              <p role="alert" className="mt-4 text-sm text-[color:var(--accent-rose)]">
                {authError}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="neon-cta h-12 px-6 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
              >
                <span>{authBusy ? 'Connecting Account...' : 'Create Account with Google'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onEnterDemo}
                className="h-12 px-5 rounded-xl text-sm font-medium text-[color:var(--text-secondary)] bg-[var(--hover-soft)] hover:bg-[var(--hover-strong)] border border-[color:var(--border-default)] transition-colors whitespace-nowrap"
              >
                Explore Demo Portal
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[color:var(--border-subtle)] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[color:var(--text-muted)]">
              <span>Google Account Auth</span>
              <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
              <span>Private Firestore Cloud Sync</span>
              <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
              <span>Instant CSV Export</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="glass-panel rounded-2xl overflow-hidden h-full min-h-[280px] sm:min-h-[360px] relative">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Somnara bioluminescent circadian wave sculpture in dark glass"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover lg:h-full"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[var(--accent-cyan-soft)] via-[var(--bg-base)] to-[var(--accent-indigo-soft)]">
                  <MoonStar className="w-10 h-10 text-[color:var(--accent-cyan)]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-[color:var(--text-tertiary)]">
                    Somnara Circadian Pattern Engine
                  </p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/85 via-[#050811]/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[color:var(--text-primary)]">
                  Nightly logs · Weekly synthesis · Habit deltas
                </span>
                <span className="font-mono tabular-nums text-[color:var(--accent-cyan)]">
                  7h 48m target window
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="capabilities" className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[color:var(--accent-cyan)]">How Somnara Works</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              Built for rapid logging and honest statistical feedback.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4 md:col-span-1">
              <div>
                <div className="flex items-center justify-between text-xs text-[color:var(--text-muted)]">
                  <span>01. Nightly Entry Form</span>
                  <MoonStar className="w-4 h-4 text-[color:var(--accent-cyan)]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[color:var(--text-primary)]">
                  20-second structured capture
                </h3>
                <p className="mt-2 text-sm text-[color:var(--text-muted)] leading-relaxed">
                  Enter lights-out and wake times with automatic duration math, 1–10 quality and readiness sliders, onset latency, wakeups, and 8 habit toggles.
                </p>
              </div>
              <p className="pt-4 border-t border-[color:var(--border-subtle)] text-xs font-mono tabular-nums text-[color:var(--accent-cyan)]">
                8 tracked pre-sleep habits
              </p>
            </article>

            <article className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4 md:col-span-1">
              <div>
                <div className="flex items-center justify-between text-xs text-[color:var(--text-muted)]">
                  <span>02. Weekly Summaries</span>
                  <CalendarRange className="w-4 h-4 text-[color:var(--accent-indigo)]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[color:var(--text-primary)]">
                  Week-over-week rhythm drift
                </h3>
                <p className="mt-2 text-sm text-[color:var(--text-muted)] leading-relaxed">
                  Step through logged weeks to compare mean quality, duration deltas, bedtime spread in minutes, and weekday vs. weekend performance.
                </p>
              </div>
              <p className="pt-4 border-t border-[color:var(--border-subtle)] text-xs font-mono tabular-nums text-[color:var(--accent-indigo)]">
                7-day interactive quality strip
              </p>
            </article>

            <article className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4 md:col-span-1">
              <div>
                <div className="flex items-center justify-between text-xs text-[color:var(--text-muted)]">
                  <span>03. Correlation Highlights</span>
                  <BarChart3 className="w-4 h-4 text-[color:var(--accent-emerald)]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[color:var(--text-primary)]">
                  Isolate what moves your score
                </h3>
                <p className="mt-2 text-sm text-[color:var(--text-muted)] leading-relaxed">
                  Compare nights with late caffeine, screens, alcohol, or a cool bedroom against baseline nights—and highlight matching points right on the trend chart.
                </p>
              </div>
              <p className="pt-4 border-t border-[color:var(--border-subtle)] text-xs font-mono tabular-nums text-[color:var(--accent-emerald)]">
                Live quality & latency deltas
              </p>
            </article>
          </div>
        </section>

        {/* Mechanism-to-Outcome Proof Strip */}
        <section id="pattern-proof" className="glass-panel rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[color:var(--border-subtle)]">
            <div>
              <p className="text-xs font-medium text-[color:var(--accent-cyan)]">Sample Pattern Output</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                Quantified signals across a 21-night cycle
              </h2>
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="inline-flex items-center gap-2 text-sm font-medium text-[color:var(--accent-cyan)] hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inspect live interactive portal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
            <div className="py-3 sm:pr-6">
              <p className="text-xs text-[color:var(--text-muted)]">Cool Bedroom (&lt;67°F)</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[color:var(--accent-emerald)]">
                +1.8 pts quality
              </p>
              <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                8.2/10 average across 14 cool nights vs 6.4/10 without.
              </p>
            </div>
            <div className="py-3 sm:px-6">
              <p className="text-xs text-[color:var(--text-muted)]">Late Caffeine (after 2 PM)</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[color:var(--accent-rose)]">
                +19m onset latency
              </p>
              <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                Average quality dropped by 2.4 points across 4 caffeinated nights.
              </p>
            </div>
            <div className="py-3 sm:pl-6">
              <p className="text-xs text-[color:var(--text-muted)]">Lights Out Before 11:00 PM</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[color:var(--accent-cyan)]">
                +2.1 pts quality
              </p>
              <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                44 minutes longer average sleep window compared to past-11 PM nights.
              </p>
            </div>
          </div>
        </section>

        {/* Account & Privacy Section */}
        <section id="privacy" className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[color:var(--accent-emerald)]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Private User Portal</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              Your sleep history stays locked to your Google account.
            </h2>
            <p className="mt-2 text-sm text-[color:var(--text-muted)] leading-relaxed">
              Sign in with Google to create your personal Somnara workspace backed by Cloud Firestore security rules, or launch the demo portal first to test the weekly summary and correlation tools with sample entries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="neon-cta h-11 px-5 rounded-xl text-sm font-semibold whitespace-nowrap disabled:opacity-60"
            >
              {authBusy ? 'Signing In...' : 'Sign In / Create Account'}
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[color:var(--border-subtle)] py-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[color:var(--text-subtle)]">
          <SomnaraLogo size="sm" />
          <span>Sleep Quality Journal & Pattern Analysis · Private Cloud Sync</span>
        </div>
      </footer>
    </div>
  );
};
