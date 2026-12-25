# Subscription Tracker

A phone app for iOS and Android that reminds you **before** a subscription renews or a free trial turns into a paid plan.

**Status:** v1.0.0 is [out for Android](https://github.com/CHAOLIN99/subscription-tracker/releases/latest). Tested on the iOS Simulator and an Android emulator, not yet on a physical phone.

<table>
  <tr>
    <td><img src="docs/screenshots/home.png" width="200" alt="Home screen listing subscriptions with the monthly total"></td>
    <td><img src="docs/screenshots/detail.png" width="200" alt="Subscription detail with the next reminder and a cancel link"></td>
    <td><img src="docs/screenshots/settings.png" width="200" alt="Settings screen with reminder time, offsets and export"></td>
    <td><img src="docs/screenshots/home-dark.png" width="200" alt="Home screen in dark mode"></td>
  </tr>
</table>

Demo video: [docs/demo.mp4](docs/demo.mp4) (31 s, adding a trial and seeing its reminder).

## The problem

People lose money on subscriptions they forget about. A CNET/YouGov survey (2025) estimated about **$205 a year** per subscriber on forgotten or underused subscriptions, and Self Financial (2026) found about **70%** of people have forgotten to cancel a free trial at least once.

## What it does

- Add a subscription or trial in seconds, with presets for common services
- Reminders N days before the charge, at a time you choose
- Trial-end reminders
- A monthly total per currency across day, week, month and year cycles
- The next reminder shown on each subscription
- A one-tap link to the cancel page
- CSV and JSON export
- Calendar export: an `.ics` file with the next 12 months of charges and trial ends, with alerts
- Dark mode
- Fully offline: no account, no analytics, no network calls

## How it works

```
SQLite --> reminder-engine --> syncNotifications() --> OS notifications
(rows)     (pure functions)    (cancel all, schedule     (iOS / Android)
                                the nearest 60)
```

**The engine.** `packages/reminder-engine` is pure TypeScript with no React, Expo or I/O. It exports `nextChargeDate`, `upcomingReminders` and `monthlyTotal`; each takes data (and `today` where dates matter) and returns data, so it is tested without a device.

- Dates are date-only strings (`"2026-01-31"`). Only a notification's `fireAt` becomes a local date-time.
- Only `firstChargeDate` and the cycle are stored. The next charge is computed every time, never saved.
- A plan started on the 31st clamps to the month's last day but keeps 31 as its anchor: Jan 31, Feb 28, Mar 31.
- A yearly plan started on Feb 29 renews on Feb 28 in non-leap years.
- Money is integer minor units (`priceMinor: 1599` is 15.99), and totals are grouped by currency, never summed across them.

**Scheduling.** iOS keeps only 64 pending local notifications and drops the rest silently. `syncNotifications()` is the one function that touches the OS: it cancels everything and reschedules the nearest 60 reminders from the engine. It runs on app open, on return to the foreground and after every data or settings change. A background task (`expo-background-task`) also runs it, but only as a best effort; the sync on app open is what the app relies on.

**Permission.** The notification prompt appears after the first subscription is added, with a short reason shown first, not on first launch.

## Decisions and trade-offs

- **Local notifications over push.** No server, and reminders fire with no internet. This is also what lets the app say "Data not collected".
- **Data on the device (SQLite).** Offline, no account. The cost is no sync between phones; cloud backup is a later item.
- **No exact alarms on Android.** Requesting the exact-alarm permission is restricted on Android 12+, and a reminder a few minutes late is fine.
- **No stored derived dates.** Storing the next charge date would drift from the cycle rules; recomputing it keeps one source of truth and makes the month-end cases testable.
- **Cancel-all-and-reschedule.** Simpler than diffing against the OS queue, and it stays correct after any edit. Notification IDs are built from the subscription, fire time and kind.
- **Text date fields, not a picker.** Avoids adding a dependency for the MVP.

## Testing

- **Vitest.** The engine has 26 tests covering every edge case in PLAN.md section 5: month-end clamping, Feb 29, reminders already in the past, trials ending today, cancelled subscriptions and DST. The app has 99.
- **Maestro.** `apps/mobile/e2e/trial.yaml` runs on both platforms: add a trial, assert the reminder the OS actually holds, then cancel it.
- **`pnpm verify`** adds lint, typecheck, Prettier, knip (dead code), jscpd (duplication) and the agent-docs line budget. CI runs it on every PR.

## Install it

**Android:** download `subscription-tracker.apk` from the [latest release](https://github.com/CHAOLIN99/subscription-tracker/releases/latest), open it, and allow installs from your browser or file manager when Android asks.

The app is not on Google Play and its developer is not registered with Google. Android's [developer verification](https://developer.android.com/developer-verification/guides) blocks a normal install of such apps in Brazil, Indonesia, Singapore and Thailand from September 30, 2026, and Google plans to extend it to other countries in 2027. There, install with `adb install subscription-tracker.apk` or use Android's advanced flow for unverified developers.

**iPhone:** there is no download, because sharing one needs a paid Apple developer account. Watch the [demo video](docs/demo.mp4), or run it on the iOS Simulator as below.

## Run it

```bash
pnpm install
pnpm --filter mobile ios        # iOS Simulator (needs Xcode, CocoaPods)
pnpm --filter mobile android    # Android emulator (needs ANDROID_HOME)
pnpm verify                     # checks and unit tests
pnpm --filter mobile e2e        # Maestro, needs a booted device
sh scripts/build-apk.sh <keystore>  # signed release APK, no EAS (needs ANDROID_HOME, JDK 21)
```

`docs/demo/seed.yaml` regenerates the screenshot data: `maestro test docs/demo/seed.yaml`.

## How it was built

AI-assisted: written with Claude Code agents, with work routed by difficulty (Haiku for routine code, Sonnet for features and the engine, Opus for planning and architecture). Every step of [PLAN.md](PLAN.md) is its own PR, reviewed by a separate agent and squash-merged after CI passes. A deep clean runs every 3 merged PRs. The rules the agents follow are in [AGENTS.md](AGENTS.md).

## What's next

- Home-screen widget showing the next renewal
- A one-time "Pro" unlock through RevenueCat
- Optional iCloud or Google Drive backup
- Import subscriptions from a bank CSV
