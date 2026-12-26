# TIP7 v0.6.1 — Daily Touch Integration

A deliberately simple, phone-first prototype of **TIP7: seven minutes a day of Stretch + Strength for golfers**.

## Prototype goal

Test the habit loop:

**Open it → complete today's circuit → leave → come back tomorrow.**

TIP7 — Stretch & Strength — belongs to **TIPOS · Build the Player.**, alongside TIP9 and TIP Digital Coach. It is the small daily physical habit layer for TIP's Stretch and Strength dimensions.

## Level 1 — FOUNDATION

Seven sequential daily sessions (missed days do not erase completed sessions):

1. **STRETCH — OPEN** — Create some space.
2. **STRENGTH — STABLE** — Build the foundation.
3. **STRETCH — ROTATE** — Turn without forcing it.
4. **STRENGTH — BASE** — Build from the ground up.
5. **STRETCH — RESTORE** — Move everything.
6. **STRENGTH — CONTROL** — Own your movement.
7. **STRETCH + STRENGTH — COMPLETE** — Put the week together.

Each circuit uses **12 × 30-second work intervals** with **10-second automatic changeovers**. Sound and vibration cues move the golfer through the circuit without needing to touch the phone.

## Challenge architecture

Level 1 is the first row of the eventual **7 Levels × 7 Days = 49 Day TIP7 Challenge**.

The design intent is progressive: Level 1 establishes the movement vocabulary and daily habit. Later levels can progressively increase range, stability, strength, rotational demand and performance intent while preserving the same simple interaction model.

## Streak behavior

The prototype tracks:

- current streak
- best streak
- lifetime TIP7 completions
- Level 1 day completion
- simple post-circuit check-ins

A completed circuit unlocks the next challenge day on the **next calendar day**. Missing a calendar day breaks the current streak, but completed work is never erased.

A **Reset prototype progress** control remains for preview testing and requires confirmation.

## Running it

`index.html` uses locally vendored shared CSS and navigation JavaScript; no build step or cross-product runtime dependency. Open it directly in a browser, or publish the `main` branch with GitHub Pages using the repository root as the Pages source.

All prototype progress is stored locally in browser `localStorage`.

## Timing

The guided sequence is **8:00** when uninterrupted: 12 × 30 seconds of work, 11 × 10-second changeovers and the existing 10-second initial preparation. The movement timing itself is unchanged.

## Safety

**Prototype preview — professional review pending.** The current routines, exercise instructions and cue sequences have not yet been professionally reviewed. TIP7 asks users to work through a comfortable, pain-free range and stop movements that cause pain. It is intended as general fitness programming, not medical or rehabilitation advice.

## Phase 1 release record — 17 December 2026

- **Pillar / theme:** TIPOS / Development; TIP Design System 1.0.0; performance lime #D7F171 on deep green #0C1914. The shared reference CSS is included in the single-file application so it remains independently deployable.
- **Crest:** exact outline path from the TIPwars product mark, with Development lime. This implements the approved cross-product outline direction rather than recolouring the full-colour master crest. No verification implication.
- **Interface:** onboarding, daily session card, optional circuit preview (movement names and timings), weekly progress, session timer, previous/pause/next, confirmed early exit, completion and optional check-in. Main controls use 48px minimum targets, visible focus and safe-area-aware spacing. Text labels distinguish paused/preparing/working and locked/completed states.
- **Preserved:** all seven routines and all 84 movement definitions/placements, timer intervals, Next/Previous semantics, local daily unlock rules, streaks, the `tip7_v02` storage key and progress schema. The existing sound/vibration functionality remains; the sound preference is not persistent yet. The README now reports the actual 8-minute sequence, including initial preparation.
- **QA:** 26 source-level checks passed using a simulated DOM, storage, local dates and timer ticks (not a browser/device test). Verified onboarding, movement count and unchanged catalog, session transitions, pause/resume, background pause, confirmed/cancelled early exit, 480 uninterrupted ticks, check-in, same-day lock, reload of progress, next-day unlock, missed day, all-seven completion, sound toggle, how-to return and reset. No missing static element references or duplicate IDs.
- **Not tested:** actual mobile/desktop browser rendering, real audio/haptics, timer drift under browser throttling, zoom/reflow, screen reader and final accessibility audit; the remote device test environment was unavailable. Preview only; no production/commercial release approval or professional approval is implied. Retain existing skip completion semantics pending Phase 2 product decision. Exercise demonstration media, content versioning and professional review deferred. No changes to TheIrishPar.com.
- **Rollback:** baseline main commit `c704fc9a93e550c4e10331b772eeb25b7299711c`; revert the Phase 1 commit if necessary. No migration or backend required.

## V1.1 experience alignment

Pinned TIPCoach header, navigation, original identity assets and Development theme. Normal header matches the shared contract; during active sessions the header is compact and Sound remains accessible. The seven-day programme and local progress schema are unchanged. See [the V1.1 compliance assessment](docs/V1.1-compliance.md) and regression tests. Preview only; no professionally validated exercise claims.


## Phase 2A — The Daily Movement Experience

- Minimal first-use introduction and direct returning-user Start TIP7 action; accurate eight-minute uninterrupted circuit duration. Foundation programme status is immediately visible.
- Read-only searchable library of the existing movement names and all 84 day-specific placements/instructions, including differing instructions for the same movement. Browse without completing or onboarding. No newly authored exercises.
- My progress shows actual existing Foundation completions, dates, check-ins and streaks. No inferred history or new progress keys. Reset remains confirmed and accessible from My progress.
- Active movement title above larger timer, explicit preparation/work/pause presentation, pinned-touch controls, existing sound and abort behavior. Optional Screen Wake Lock where supported: release on pause/exit/completion and when backgrounded; no effect on timer or unsupported environments.
- Completion gives the next available action, optional existing check-in and a return to TIPCoach when arriving through a valid movement handoff.
- Preserved: exact original inline engine, all days and instructions, 30/10 intervals, 480-second uninterrupted duration, local daily unlocks, original skip-credit semantics, `tip7_v02` schema, design system 1.1.0, local TIPCore 0.1.3 menu and 0.1.4 focus slice, and Coach handoff script. No new programme, accounts, integration or production release.
- Source and browser regression: see `tests/phase2a.mjs` and the Phase 2A validation workflow. Public verification compares exact deployed files. Professional content review and physical-device sign-off are still pending.


## Phase 2A.1 — First-Time Golfer Experience

- Fresh and returning golfers land on the same daily homepage. First-time reading, library browsing, progress and preparation do not write any progress; onboarding is recorded only on explicit Begin session.
- Seven plain-language display titles, consistent across home, preparation, movement library, progress, active circuit, completion and Coach handoff. The original theme identifiers and Coach movement mappings are unchanged.
- Start today's session opens preparation with space/equipment notes derived from existing instructions, sound control, existing 10/30-second intervals and a clear Begin session action. Preview opens the same preparation screen with all 12 movements expanded. The timer does not run in preparation. A final availability check prevents stale preparation from starting a different or locked circuit.
- Non-interactive Foundation completion bar replaces the numbered boxes. Movement Library and My progress remain accessible; the original professional-review note is visible before the timer starts. No newly authored movement instructions or claims of professional validation.
- Original inline engine, all 84 movement placements, durations, skip/pause/stop rules, daily progression, `tip7_v02` schema, Coach handoff and TIPCore remain unchanged. No production release.
- Verify with `node tests/regression.mjs`, `node tests/phase2a.mjs`, Coach handoff, universal menu, focus, and original header/browser regression in the Phase 2A.1 workflow.


## Phase 2B — Guided Movement Experience

- Compact active header and distinct preparation, movement and paused states; large countdown and interval meter, uninterrupted circuit time remaining, movement number and next-movement name. The circuit automatically changes intervals as before. The original written how-to and cue remain visible, with no new exercise prescription.
- Explicit midpoint guidance on the 25 existing placements which already request a halfway/15-second transition. A distinct short sound cue and optional spoken reminder fire exactly once when crossing the existing midpoint; alternating movements without an explicit midpoint remain unchanged.
- Optional device speech guidance (off by default, no new storage): movement name during preparation, existing cue at work start, explicit midpoint message. Sound mute suppresses both beeps and voice. Speech cancels on pause, background, movement transition and exit; unavailable or failed speech falls back to visual cues and original timing. Local English voice preferred if available. Physical-device sound/voice, haptics and wake-lock require real-device testing.
- Responsive portrait and compact landscape typography, accessible controls, shared reduced-motion/focus standards, no external media or runtime dependencies. Professionally reviewed demonstrations remain a separate workstream; the prototype notice and written instructions are retained.
- Original inline engine byte-identical, all 84 movement placements and 30/10-second intervals unchanged, 480 seconds uninterrupted, existing skip-credit behavior, local calendar progression, storage key/schema, TIPCoach and TIPCore unchanged.
- Phase 2B workflow validates original source and browser regressions and captures before/after screens, all seven circuits and all 25 explicit midpoint placements, simulated voice/tones, responsive and enlarged-text checks. Public workflow checks exact deployed assets. Pages testing only.

## V0.6.1 — Daily Touch Integration

The locally vendored, checksummed TIPCore 0.5.0 / Daily Touch Contract 1.0.0 slice (release `48ca31adf43dab821e95dca7d4bcdb4b513037df`, matching Registry 2.0.0) connects qualifying TIP7 completion to TIPClubhouse V0.5A within the same browser/storage partition. Navigation remains on TIPCore 0.4.0, focus 0.1.4 and Design System 1.1.0. Public pillar: TIPTraining · Build the Player. No other product or live site change.

- An independent transient observer marks only naturally elapsed complete 30-second work intervals of the explicit guided session. All 12 are required; skipping preparation or returning to complete missed work is fine. Pause, background, skip, early exit, visits, review, check-in and old progress are never credited. Existing product skip-credit rules, programme, instructions, 480-second circuit, audio/voice, progress and TIPCoach remain unchanged.
- At natural finish, capture the actual UTC instant, validate current persisted eligibility, call the existing completion/save, and validate saved readback. Use opaque cryptographically random Foundation generation + circuit index for idempotence. Transactional product identity in `tip7.daily-touch.identity.v1` and a separate reset marker `tip7.daily-touch.reset.v1` guard duplicates and stale/reset sessions. Rotate only after real confirmed reset; prior Daily Touch events remain. A malformed, unavailable or ambiguous identity suppresses optional credit. No new fields in `tip7_v02`; no new progress history or backfill.
- Only the seven contract event fields are recorded in the shared optional IndexedDB ledger. No exercises, check-ins, scores, personal or health information, source saves, external requests, or accounts. ET participation day is independent of the product's existing local-day gating. No claim that physical movement was measured. The golfer is never asked to continue for a streak.
- Optional errors/blocked storage do not affect product progress, timer or navigation. No synthetic durable fallback. If navigation or storage loss interrupts optional recording there is no invented retry/backfill. Clearing browser storage can lose local records; separate installed app, browser, profile, private or device contexts do not imply continuity.
- Validation: source parity and pinned bundle verification plus actual Clubhouse V0.5A browser consumer checks in isolated same-origin test contexts. See [adoption decisions and test scope](docs/daily-touch-integration.md). Physical-device installed Home Screen continuity, actual audio/haptics and professional review remain separate gates. Pages preview only.
