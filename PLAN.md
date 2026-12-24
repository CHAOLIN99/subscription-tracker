# Subscription & Trial Tracker — Build Plan

_Project #1 from "Top 20 Simple Software Ideas". Plan written 2026-12-21._

## 1. Goal

A phone app for **iOS and Android** that stops people paying for subscriptions they forgot, and for free trials that quietly turn into paid plans.

**Success for the MVP:** you add a subscription in under 20 seconds, and the phone reminds you **before** the charge happens. This works offline, with no account.

**Portfolio goal:** an installable Android app on GitHub Releases, with no paid developer accounts, a tested and reusable **reminder engine** (used again in projects #2 and #3), and a README written as a case study.

---

## 2. Key decisions

| Decision                 | Choice                                                                | Why                                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cross-platform framework | **React Native with Expo** (TypeScript)                               | One codebase for iOS and Android. TypeScript carries over to project #2 (Next.js), so the reminder engine can be shared. Expo prebuild gives standard native projects that build locally for free. |
| Where data lives         | **On the device** (SQLite through `expo-sqlite` + Drizzle ORM)        | Works offline, needs no server or login, and lets the app promise "Data not collected", which is a selling point. Cloud sync can come later.                                                       |
| Reminders                | **Local scheduled notifications** (`expo-notifications`)              | No push server needed, and reminders still fire with no internet.                                                                                                                                  |
| Navigation               | Expo Router                                                           | File-based routes, the default in Expo.                                                                                                                                                            |
| Testing                  | Vitest for the engine; Maestro for end-to-end flows on both platforms | The engine is pure logic, so it can be tested heavily. Maestro runs the same flow file on iOS and Android.                                                                                         |
| Builds & distribution    | Local Gradle release build, APK on GitHub Releases                    | Free: no EAS plan or developer accounts. EAS + store submission stays possible later.                                                                                                              |

**Not in the MVP:** bank or email import, cloud sync, accounts, payments for "Pro".

---

## 3. Project structure

The reminder engine lives in its own package, so projects #2 and #3 can import it later.

```
subscription-tracker/
├── apps/
│   └── mobile/                 # Expo app (iOS + Android)
│       ├── app/                # Expo Router screens
│       ├── src/db/             # Drizzle schema + migrations
│       ├── src/notifications/  # Turns engine output into OS notifications
│       └── e2e/                # Maestro flows
├── packages/
│   └── reminder-engine/        # Pure TypeScript, no React Native code
│       ├── src/recurrence.ts   # next charge date math
│       ├── src/reminders.ts    # which reminders to fire, when
│       └── test/
├── PLAN.md
└── README.md
```

---

## 4. Data model

```ts
type Subscription = {
  id: string;
  name: string; // "Netflix"
  priceMinor: number; // money in cents (1599 = $15.99), never floats
  currency: string; // "USD"
  cycle: { unit: 'day' | 'week' | 'month' | 'year'; every: number }; // every 1 month, every 3 months…
  firstChargeDate: string; // "2026-01-31", date only, no time zone
  trialEndDate?: string; // set when it is a free trial
  cancelUrl?: string;
  category?: string; // Streaming, Software, Fitness…
  status: 'active' | 'cancelled';
  remindDaysBefore: number[]; // default [3, 1]
  notes?: string;
  createdAt: string;
};

type Settings = {
  reminderTime: string; // "09:00" in local time
  defaultRemindDaysBefore: number[];
  displayCurrency: string;
};
```

**Rule:** don't store the next charge date. Compute it from `firstChargeDate` + `cycle` every time, so it can never get out of date or drift.

---

## 5. Reminder engine (the reusable core)

Pure functions with no I/O, so they are easy to test:

- `nextChargeDate(sub, today)` → the next date the user will be charged.
- `upcomingReminders(subs, settings, today, horizonDays)` → a sorted list of `{ subId, fireAt, kind: 'renewal' | 'trial-end', daysBefore }`.
- `monthlyTotal(subs)` → yearly plans divided by 12, weekly plans × 52 / 12 and daily plans × 365 / 12, grouped by currency.

**Edge cases that need tests:**

- A monthly plan that started on Jan 31 → Feb 28 (or Feb 29), then Mar 31. Clamp to the month's last day, but keep the original day of month.
- A yearly plan that started on Feb 29.
- A reminder date that has already passed (added the day before the charge) → skip it, don't fire it late.
- A trial that ends today, and a trial that ends before its first reminder offset.
- Cancelled subscriptions → no reminders.
- Daylight-saving-time changes: dates are stored without a time zone, and `fireAt` is built in the phone's local time.

---

## 6. Platform constraints (iOS vs Android)

| Issue                                                | Platform             | Plan                                                                                                                                                             |
| ---------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Only **64 pending local notifications** allowed      | iOS                  | Schedule only the nearest ~60 reminders. Reschedule everything whenever the app opens, data changes, or the background task runs.                                |
| Notification permission must be requested at runtime | iOS, and Android 13+ | Ask after the user adds their first subscription, with a short explanation of why. Don't ask on first launch.                                                    |
| Exact alarms restricted                              | Android 12+          | A reminder that fires a few minutes late is fine, so use normal (inexact) scheduled notifications and avoid the exact-alarm permission.                          |
| Notification channels required                       | Android              | Create a "Renewal reminders" channel.                                                                                                                            |
| Background refresh is best-effort                    | Both                 | Use `expo-background-task` to reschedule, but never rely on it. Rescheduling when the app opens is the main mechanism.                                           |
| Developer accounts                                   | Both                 | Not needed for now: Android ships as an APK on GitHub Releases and iOS is shown by video. App Store would be $99/yr (TestFlight included), Google Play $25 once. |

**Rescheduling algorithm** (`syncNotifications()`):

1. Load active subscriptions and settings.
2. `upcomingReminders(..., horizonDays: 90)` → take the first 60.
3. Cancel all scheduled notifications, then schedule the new list, with IDs built from `subId + date`.
4. Run on: app start, app returning to foreground, any add/edit/delete, settings change, background task.

---

## 7. Screens

1. **Home**: the monthly total at the top, then an "Upcoming" list sorted by next charge date. Trials get a badge ("Trial ends in 2 days"), and anything due within 3 days is highlighted.
2. **Add/Edit**: name, price, currency, cycle, first charge date, optional trial end date, cancel link, reminder offsets. Common services can be picked from a short preset list to fill the form quickly.
3. **Detail**: next charge date, total paid per year, an **"Open cancel page"** button, and **"I cancelled it"**.
4. **Settings**: reminder time, default offsets, display currency, export to CSV/JSON/calendar (`.ics`), notification permission status.

Accessibility: support Dynamic Type and font scaling, label buttons for screen readers, and never show information by color alone.

---

## 8. Milestones

### Weekend 0: setup (≈3 h)

- [x] Create the monorepo, the Expo app and the `reminder-engine` package
- [x] Set up TypeScript strict mode, ESLint, Prettier, Vitest, knip (dead code), jscpd (duplication) and `scripts/check-agent-docs.sh`, all run by `pnpm verify`
- [x] App runs on the iOS Simulator and an Android emulator
- [x] GitHub repo, with CI that runs lint and engine tests _(only if the repo is public. For a private repo, test locally)_

### Weekend 1: core logic + data (≈12 h)

- [x] Engine: `nextChargeDate`, `upcomingReminders`, `monthlyTotal`, tests for every edge case in §5
- [x] SQLite schema + migrations; CRUD for subscriptions and settings
- [x] Home, Add/Edit and Detail screens working with real data

### Weekend 2: reminders + polish + ship (≈12 h)

- [x] `syncNotifications()` + permission flow + Android channel
- [x] Background task for rescheduling
- [x] Settings screen, CSV/JSON export, presets, empty states, dark mode
- [x] Maestro flow: add a trial, check the reminder is scheduled, mark it cancelled
- Free distribution _(changed 2026-12-21: no store fees. App Store is $99/yr, Google Play $25 once)_:
  - [x] Calendar export: an `.ics` file with each active subscription's charges for the next 12 months as separate events, with an alert at each reminder offset and the reminder time. A trial's end date is an event too. Shared like the CSV export, with no network. Separate events rather than an `RRULE`, because `RRULE` skips short months instead of clamping (§5).
  - [x] A signed release APK, built on the Mac with no EAS (`expo prebuild` + Gradle). The keystore stays out of git. `scripts/build-apk.sh` builds and signs it. Attach it to a GitHub Release. First check Android's current rules for installing apps from outside the Play Store.
  - [x] README: how to install the APK; iPhone readers get the demo video
- [x] README case study, screenshots, a 30-second demo video

### Later (v1.1+)

- Home-screen widget ("$84/mo · Spotify renews tomorrow")
- A one-time "Pro" unlock ($3–$5) through RevenueCat: unlimited items, custom categories, themes
- Optional iCloud / Google Drive backup
- Import subscriptions from a bank CSV

---

## 9. MVP is done when

- [ ] A user can add, edit, cancel and delete subscriptions and trials on both iOS and Android
- [ ] Reminders fire at the chosen time, N days before the charge, on real devices of both platforms
- [ ] The monthly total is correct across mixed billing cycles
- [ ] Engine test coverage ≥ 90%, and every §5 edge case has a test
- [ ] The app works fully in airplane mode
- [ ] Installable on Android from a GitHub Release; shown on iOS through the demo video

---

## 10. Portfolio payoff

- **Résumé line:** "Built a cross-platform (iOS/Android) subscription tracker in React Native/Expo with an offline-first SQLite store and a tested recurrence and reminder engine that works around the iOS 64-notification limit. The engine was later reused in two other products."
- **Interview stories:** date math edge cases, how the notification limits are handled, why the data stays on the device, how the engine was designed to be shared.
- **Demo assets:** a GitHub Release APK link, a short screen recording, an architecture diagram in the README.

---

## 11. Open questions

- App name (it should be checked against both app stores)
- Default currency and whether one person's subscriptions can be in several currencies (the plan supports it; the UI could hide it at first)
- Whether to add store listings later (Google Play $25 once, Apple $99/yr) if the free route is not enough
