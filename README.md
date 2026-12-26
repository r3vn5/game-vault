# Game Vault

Game Vault is a Next.js 16 app for discovering games, tracking a personal library, and sharing player profiles.

## Stack

- Next.js 16 / React 19 / TypeScript
- PostgreSQL with Prisma
- Neon Managed Better Auth for email/password authentication
- ImgBB for profile image hosting

## Local setup

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_URL` and `RAWG_API_KEY`.
4. Set `NEON_AUTH_BASE_URL` to the Neon Auth URL for the branch used by this deployment.
5. Generate a cookie secret with `openssl rand -base64 32` and set `NEON_AUTH_COOKIE_SECRET`.
6. Rotate the ImgBB key that was previously committed to the public repository. Set the replacement as `IMGBB_API_KEY` locally and in Vercel. Do not commit the key.
7. Apply the Prisma migration and generate the client:

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

8. Start the app: `npm run dev`.

## Authentication and deployment

Neon Auth email/password is enabled on the configured Neon production branch. The following origins are trusted for auth redirects:

- `https://game-vault-two-theta.vercel.app`
- `http://localhost:3000`

Add any additional Vercel preview or custom production origins to Neon Auth's trusted domains before testing sign-in on those URLs.

Set these variables in Vercel for the target environment: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `IMGBB_API_KEY`, and `RAWG_API_KEY`. Redeploy after changing environment variables.

## Features

- Email/password sign-up and sign-in
- Server-side session checks for profile, uploads, and library mutations
- Profile avatar and banner uploads (JPG, PNG, WEBP, GIF; max 5 MB)
- Player search, friend requests, accept/reject, and friend removal
- Personal game library with status, rating, hours, and review

## Notes

- Do not use a user-supplied email or localStorage value as an identity. Server routes resolve the signed-in user from the Neon Auth session.
- The friend-request schema is introduced by the migration in `prisma/migrations`.
- The ImgBB key previously present in the repository must be rotated in ImgBB. Removing it from the current source does not remove it from Git history.
- Run `npm run lint` and `npm run build` before promoting the branch to production.
