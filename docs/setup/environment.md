# Environment Setup

This guide explains the basic project setup in plain language.

## What you need

- **Node.js 18 or newer**: runs the JavaScript tools.
- **npm 9 or newer**: installs packages.
- **Expo CLI**: starts the mobile app during development.
- **Supabase CLI**: runs a local Supabase database when needed.
- **Docker Desktop**: required only if you want to run Supabase locally.

## Fast setup

```bash
git clone https://github.com/srnhll88/opensource.git
cd opensource
npm run setup
npm run start
```

`npm run setup` checks your machine, installs packages, and helps create `.env`.

## Manual setup

If you prefer doing it yourself:

```bash
npm install
cp .env.example .env
npm run start
```

Then fill `.env` with your Supabase and PowerSync values.

## Environment values

| Value                           | What it means                             | Required?         |
| ------------------------------- | ----------------------------------------- | ----------------- |
| `EXPO_PUBLIC_SUPABASE_URL`      | Your Supabase project URL                 | Yes               |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase key used by the app       | Yes               |
| `SUPABASE_SERVICE_ROLE_KEY`     | Private server key for admin scripts only | Local/server only |
| `EXPO_PUBLIC_POWERSYNC_URL`     | Your PowerSync sync endpoint              | Yes for sync      |
| `EXPO_PUBLIC_APP_NAME`          | App display name                          | Optional          |
| `EXPO_PUBLIC_APP_SLUG`          | App slug for Expo                         | Optional          |

Never commit your real `.env` file.

## Check that everything works

```bash
npm run lint
npm run typecheck
npm test
npm run i18n:check
npm run verify:docs
```

If these commands pass, your local setup is healthy.
