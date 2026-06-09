# Starter Kit Comparison

This page explains why this project exists and how it differs from common React
Native starter options.

## Short answer

Use this starter when you want **offline-first data sync** with Supabase and
PowerSync already wired into a real Expo app foundation.

## Comparison table

| Need                         | This starter | Ignite | Obytes template | Basic Expo starter | PowerSync demo apps |
| ---------------------------- | -----------: | -----: | --------------: | -----------------: | ------------------: |
| Expo + React Native app base |          Yes |    Yes |             Yes |                Yes |              Varies |
| Supabase integration         |          Yes |     No |         Partial |                 No |              Varies |
| PowerSync integration        |          Yes |     No |              No |                 No |                 Yes |
| Local SQLite-first data path |          Yes |     No |              No |                 No |                 Yes |
| Auth patterns                |          Yes | Varies |          Varies |                 No |          Demo-level |
| Notification system          |          Yes |     No |              No |                 No |                  No |
| Multi-language setup         |          Yes |    Yes |             Yes |                 No |                  No |
| RTL-ready foundation         |          Yes | Varies |          Varies |                 No |                  No |
| Production design system     |          Yes |  Basic |  Tailwind-style |                 No |                  No |
| CI and quality gates         |          Yes |    Yes |             Yes |                 No |                  No |
| AI-agent audit skills        |          Yes |     No |              No |                 No |                  No |

## When this starter is the best fit

Choose this starter if your app:

- must work offline,
- stores user-owned data,
- needs Supabase as the backend,
- needs reliable sync between local and cloud data,
- needs auth, notifications, i18n, and a design system from day one,
- should be easy for AI agents and human contributors to audit.

## When another starter may be better

Use a simpler Expo starter if:

- your app is mostly static,
- you do not need offline data,
- you do not need Supabase or PowerSync,
- you only want a very small learning example.

Use Ignite if:

- you want a long-established React Native starter,
- local-first sync is not your main requirement.

Use a PowerSync demo app if:

- you only want to study PowerSync in isolation,
- you do not need a full app foundation.

## Main differentiator

This is not only a UI starter. It combines:

```text
mobile app shell
+ local SQLite
+ PowerSync
+ Supabase
+ auth
+ notifications
+ i18n
+ design system
+ tests
+ CI
+ AI-agent audit skills
```

That combination is the project’s strongest open-source value.
