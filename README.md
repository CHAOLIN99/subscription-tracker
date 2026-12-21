# Subscription Tracker

A phone app for iOS and Android that reminds you **before** a subscription renews or a free trial turns into a paid plan.

> **Status:** planning. See [PLAN.md](PLAN.md) for scope, design and milestones.

## Why

People lose money on subscriptions they forget about. Surveys estimate about **$205 a year** per subscriber on forgotten or unused subscriptions, and about **70%** of people have forgotten to cancel a free trial at least once.

## What it will do (MVP)

- Add a subscription or free trial in under 20 seconds
- Get reminders 3 days and 1 day before a charge (adjustable)
- See your total monthly spend across weekly, monthly and yearly plans
- Open a saved cancel link in one tap
- Works fully offline. No account, and your data never leaves your phone.

## Tech

React Native + Expo (TypeScript) · SQLite (`expo-sqlite` + Drizzle) · local notifications (`expo-notifications`) · Vitest · Maestro · EAS Build

The scheduling and reminder logic lives in a separate pure-TypeScript package, `packages/reminder-engine`, designed to be reused in other projects.
