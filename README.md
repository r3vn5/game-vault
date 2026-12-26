# Game Vault

Game Vault is a Next.js 16 game-discovery and personal-library app. It combines IGDB's structured game database with RAWG's player ratings and Metacritic metadata, with Neon Managed Better Auth for accounts.

## Stack

- Next.js 16 / React 19 / TypeScript
- PostgreSQL with Prisma
- IGDB API (primary game catalog and metadata)
- RAWG API (player ratings, Metacritic scores, descriptions and enrichment)
- Neon Managed Better Auth (email/password and email verification)
- ImgBB for profile image hosting

## API credentials

All provider credentials are server-side only. Never expose them in client components, public environment variables, or Git.

### IGDB

1. Create a Twitch account and enable two-factor authentication.
2. Register an application in the Twitch Developer Console with Client Type **Confidential**.
3. Copy the Client ID and Client Secret into `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET`.
4. IGDB API documentation: https://api-docs.igdb.com/

### RAWG

1. Get a key at https://rawg.io/apidocs.
2. Set it as `RAWG_API_KEY`.
3. RAWG requires an active hyperlink to RAWG on every page where its data or images are used. The game discovery and detail pages include attribution links. Review RAWG's current API terms before public or commercial use.

## Local setup

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL`, `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`, and `RAWG_API_KEY`.
4. Set `NEON_AUTH_BASE_URL` to the Auth URL for the Neon branch used by this deployment.
5. Generate a cookie secret with `openssl rand -base64 32` and set `NEON_AUTH_COOKIE_SECRET`.
6. Set a rotated `IMGBB_API_KEY` if profile image uploads are enabled.
7. Generate Prisma Client: `npx prisma generate`.
8. Start the app: `npm run dev`.

## Existing database and Prisma baseline

The production database predates Prisma migration history. If `npx prisma migrate deploy` reports `P3005`, **do not run `prisma migrate reset`**.

The `0_init` migration describes the existing schema, and `prisma/schema.baseline.prisma` is provided to compare against the live database. Before marking the baseline as applied, compare the database with that schema. In PowerShell, load the local connection string without printing it:

```powershell
$env:DATABASE_URL = (Get-Content .env | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1) -replace '^DATABASE_URL=', '' -replace '^"|"$', ''
npx prisma migrate diff --from-url "$env:DATABASE_URL" --to-schema-datamodel prisma/schema.baseline.prisma --script
```

Only if the diff is empty (or you have reconciled every difference and confirmed the schema matches), mark the baseline as applied and deploy the later migrations:

```powershell
npx prisma migrate resolve --applied 0_init
npx prisma migrate deploy
npx prisma generate
```

If the diff shows any unexpected changes, stop and review it before running `migrate resolve` or `migrate deploy`. The dual-provider migration preserves existing RAWG-backed rows and their UserGame relations while separating internal game IDs from external IGDB/RAWG IDs.

## Email verification

The app uses Neon Managed Better Auth email verification with one-time codes. The required-verification setting must be enabled on the Neon branch used by the deployment. Before enabling it on a live branch, deploy the updated UI and verify sign-up, code delivery, code verification, sign-in, and password-reset flows. Neon recommends a dedicated SMTP provider for production delivery; the shared sender is intended for development and testing.

## Features

- IGDB-powered game search, with RAWG enrichment
- Separate IGDB community/critic ratings, RAWG player rating, and Metacritic score
- Detailed game pages: screenshots, artworks, trailers, genres, themes, modes, platforms, developers, publishers, engines, franchises, collections, and official links when available
- Email/password accounts with required email verification and email OTP password recovery
- Server-side session checks for profile, uploads, friends, and library mutations
- Profile avatar/banner uploads (JPG, PNG, WEBP, GIF; max 5 MB)
- Player search, friend requests, accept/reject, and friend removal
- Personal game library with status, rating, hours, and review

## Deployment

Set these variables in Vercel for the relevant environments: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET`, `RAWG_API_KEY`, and `IMGBB_API_KEY`. Redeploy after changing environment variables.

Add every production and preview origin that uses Neon Auth to the branch's trusted origins. Run `npm run lint` and `npm run build`, then test sign-up, verification, sign-in, password reset, search, detail pages, and library saving before promoting the branch.
