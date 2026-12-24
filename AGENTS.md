# AGENTS.md: subscription-tracker

Agent instructions (`CLAUDE.md` is a symlink to this file). Budget: 80 lines, checked in CI by `scripts/check-agent-docs.sh`. Only what the code does not tell you. Scope, data model, milestones and definition of done: [PLAN.md](PLAN.md). Read it before starting a feature; a changed decision updates `PLAN.md` in the same change.

**Optimize for a reminder that fires before the charge, every time, on both platforms.**

## What this is

Subscription and free-trial tracker for **iOS and Android**: React Native + Expo, TypeScript strict. Offline-first: SQLite on the device, no account, no server, reminders are local scheduled notifications.

## Commands

```bash
pnpm install                              # pnpm workspaces, not npm or yarn
pnpm verify                               # typecheck + lint + format + tests + dead code + duplication + agent-docs budget. Before every commit.
pnpm --filter reminder-engine test        # Vitest, engine only (fast, no simulator)
pnpm --filter mobile start                # Expo dev server; i (iOS) or a (Android)
pnpm --filter mobile ios                  # native build + run on the iOS Simulator (needs Xcode, CocoaPods)
pnpm --filter mobile android              # native build + run on an Android emulator (needs ANDROID_HOME)
pnpm --filter mobile typecheck            # tsc --noEmit; Metro does not type check
npx expo-doctor                           # after changing any dependency
pnpm --filter mobile e2e                  # Maestro, same flows on both platforms; needs a booted device, not in verify
sh scripts/deep-clean-due.sh              # merged PRs since the last deep clean
```

Layout: `apps/mobile/` (Expo Router screens in `app/`, `src/db`; `src/notifications`; `e2e/` Maestro flows) and `packages/reminder-engine/` (pure TypeScript: recurrence, reminders, totals).

## Architecture rules

1. **The engine is pure.** `packages/reminder-engine` imports no React, React Native, Expo or I/O; it takes data (and `today` where dates matter) and returns data. It will be reused by other projects, so a platform import there is a bug. Every date edge case in `PLAN.md` §5 has a test.
2. **Never store derived dates.** Store `firstChargeDate` + `cycle`; compute `nextChargeDate` every time. Dates are date-only strings (`"2026-01-31"`). Only a notification's `fireAt` becomes a local date-time, from the `reminderTime` setting.
3. **Money is integer minor units.** `priceMinor: 1599` = 15.99 in `currency`. No floats for money. Totals are grouped by currency, never summed across currencies.
4. **One function owns OS notifications.** Only `syncNotifications()` (`apps/mobile/src/notifications/`) schedules or cancels: it cancels all and reschedules the nearest ~60 from the engine. Screens change data, then call it.

## Platform traps

- iOS keeps at most **64** pending local notifications and silently drops the rest; hence the ~60 cap and resync on app start, foreground, every data or settings change, and the background task. Background tasks are best-effort on both platforms; resync on app open is the real mechanism.
- Android 12+: never request `SCHEDULE_EXACT_ALARM`; a few minutes late is fine. Create the "Renewal reminders" channel before scheduling.
- Notification permission (iOS, Android 13+): ask after the first subscription is added, with a reason, never on first launch.
- Month-end: a plan started on the 31st clamps to the month's last day but keeps 31 as its anchor (Jan 31 → Feb 28 → Mar 31). Feb 29 yearly plans renew Feb 28 in non-leap years.
- Android 17 debug builds ask for local-network access to reach Metro. By hand, decline it and use `adb reverse tcp:<port> tcp:<port>` plus Dev Settings → debug server host `localhost:<port>`; Maestro's `clearState` resets Dev Settings, so the flows allow it.
- `ios/` and `android/` come from `npx expo prebuild` and are gitignored; native config goes in `app.config.ts`.

## Conventions

- No `any`. `@/` path aliases in the app, not `../../`.
- Every screen handles loading, empty and error states. Support font scaling, label icon buttons, never show meaning by color alone.
- Privacy: no analytics, tracking or network calls. The app promises "Data not collected"; any network call needs a `PLAN.md` change first.

## Model routing (on top of the global playbook)

Default tiers come from the owner's global playbook (`~/Desktop/agent-playbook.md`): free/Haiku for mechanical and routine work, Sonnet for features and review, Opus for planning and deep analysis. Here:

- **Start at Sonnet**: anything in `packages/reminder-engine`, `syncNotifications()`, permissions, the background task, money or date code. A subtle bug there is a missed reminder.
- **Opus**: changes to the data model, the engine's public API or an architecture rule above; the privacy review before a public release.
- **Haiku**: screens, forms and CRUD that follow an existing pattern; tests for edge cases already listed in `PLAN.md` §5; docs.

## How to work

- Least code that does the task: no unrequested features, no abstractions for one-time code, no handling for cases that can't happen. Search for an existing helper first; match the surrounding style.
- Comments explain why; no history narration ("now", "fixed", "Step 1"). Delete dead code and docs that no longer match.
- Never weaken or delete a test, lint rule or check to make it pass; never `--no-verify`.
- Context: `.claude/settings.json` sets `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=30`, so sessions auto-compact at 30% context; past that, recalling old context wastes tokens. Finish or hand off the current step before then.

## Merging: one step = one PR

- Work through `PLAN.md` one checklist step at a time: one branch and one PR per step, each started from the merged `main`.
- Before merging, clean the PR's own diff: comments that restate the code or narrate history, dead code, duplicates, unused deps. Rerun `pnpm verify`.
- Merge only when `pnpm verify` and CI pass and a separate reviewer agent approved. Always squash merge: `gh pr merge --squash --delete-branch` (the repo allows nothing else).
- PR body follows the template: verification receipts, what was NOT checked, AI assistance.

## Deep clean (every 5 merged PRs)

`.github/workflows/deep-clean.yml` opens a `deep-clean` issue after every 5th merged PR, listing them. Run it as one PR that closes the issue, following [docs/deep-clean.md](docs/deep-clean.md).

## Stop and ask first

- Any change to the data model, recurrence rules, reminder offsets or notification limits.
- New dependencies, any network call, or anything that weakens the privacy promise.
- Features marked "Later", and paid steps (developer accounts, EAS plans).
