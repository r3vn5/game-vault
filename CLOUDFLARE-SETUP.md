# Game Vault — Cloudflare Workers preview

This branch prepares the existing Next.js application for a separate Cloudflare Workers preview. It does not replace Vercel or change the production domain.

## Runtime

- Next.js 16.5.3 with the official OpenNext Cloudflare adapter.
- Worker entrypoint: `.open-next/worker.js`.
- Static assets: `.open-next/assets`.
- Node.js compatibility: `nodejs_compat`.
- Prisma 6 uses the Neon serverless driver adapter (no Rust query engine).
- Cache Components are disabled on this deployment path because the current OpenNext adapter does not fully support them yet.

## Required secrets

Set these in Cloudflare Workers → Settings → Variables and Secrets, and also in Workers Builds build-time environment variables when connecting the repository:

- `DATABASE_URL`
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_COOKIE_SECRET`
- `RAWG_API_KEY`
- `IGDB_CLIENT_ID`
- `IGDB_CLIENT_SECRET`

Use the existing Neon **preview** branch for initial testing. Do not use the production Neon branch for preview testing. Never commit secrets or place them in `.dev.vars.example`.

## Build and preview

The scripts install the pinned OpenNext adapter and Prisma Neon adapter without changing the committed lockfile:

- `npm run cf:build`
- `npm run cf:preview`
- `npm run cf:deploy` (requires Cloudflare authentication)

The OpenNext adapter version is pinned to 1.20.20 or later is required for Next.js 16.5 with Turbopack.

## Deployment safety checklist

1. Connect GitHub repository `r3vn5/game-vault` and select branch `feat/cloudflare-hosting`.
2. Set all six secrets above. Do not paste their values into chat or GitHub.
3. Confirm the build command is `npm run cf:build`.
4. Deploy only as a preview / separate Worker first.
5. Test homepage, search, game detail, signup, email verification, login/logout, library, profiles, follows, friend requests, and direct messages.
6. Confirm all preview database operations target the isolated Neon preview branch.
7. Keep Vercel and its production domain untouched until the preview passes.

No database migration is run by these scripts. Do not run `prisma migrate`, `db push`, or destructive SQL against production as part of hosting setup.
