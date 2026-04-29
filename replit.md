# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

- **api-server** — Express 5 API placeholder (default scaffold).
- **mockup-sandbox** — design canvas for component previews.
- **ledger** — Expo (React Native + TypeScript) offline-first personal expense tracker.
  - Local SQLite (`expo-sqlite`) for categories / expenses / receipts; AsyncStorage for prefs.
  - Receipts stored under `${FileSystem.documentDirectory}receipts/` via `expo-file-system/legacy`.
  - File-system + native receipt copy is no-op on web; SQLite uses OPFS via wasm (`metro.config.js` adds `wasm` to `assetExts`).
  - Fonts: DM Serif Display (display), DM Sans (body), JetBrains Mono (numerics).
  - Palette: warm off-white `#F5F4F1`, deep forest green `#2D5A3D`, full dark mode via `SettingsContext`.
  - Routing: `app/index.tsx` (home), `app/category/[id].tsx`, `app/settings.tsx`, `app/onboarding.tsx`, `app/receipt-viewer.tsx`.
  - Providers: `SettingsProvider` (currency / date format / theme / view + sort mode / onboarding flag) and `DataProvider` (categories with stats + overall totals, pub/sub `subscribe()` from `lib/db.ts`).
  - First-run: `onboardingComplete=false` redirects from home to `/onboarding`.
