# Netlify deployment setup

This branch prepares Game Vault for a Netlify preview deployment. It does not change the database provider or authentication implementation.

## Connect the repository

1. Create/sign in to a Netlify account: https://app.netlify.com/
2. Choose **Add new project → Import an existing project → GitHub**.
3. Select `r3vn5/game-vault` and choose branch `feat/netlify-hosting`.
4. Use the detected Next.js settings. The build command is `npm run build`; publish directory is `.next`. Netlify's current Next.js adapter is automatically applied; do not pin a separate adapter version.

## Environment variables

Copy the existing values from the Vercel project settings into Netlify's environment variables. Do not put secrets in GitHub or commit a `.env.local` file.

At minimum, the preview deployment needs the same values used by the working Game Vault preview:

- `DATABASE_URL` — connection string for the isolated Neon preview branch, not production.
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_COOKIE_SECRET`
- `RAWG_API_KEY`
- `IGDB_CLIENT_ID`
- `IGDB_CLIENT_SECRET`

Also copy any other variables required by the current application (for example OAuth provider credentials) from the matching Vercel environment if those features are enabled. Configure server secrets for both build and function/runtime use where Netlify offers scope selection. Never prefix server secrets with `NEXT_PUBLIC_`.

After adding or changing environment variables, trigger a fresh deploy.

## Verification before switching traffic

- Open the Netlify preview URL and verify the home page and mobile layout.
- Test game search and game detail loading (IGDB + RAWG).
- Test sign-up, email verification, sign-in, sign-out, and session persistence.
- Test library add/update, profile, follow/friend actions, and direct messages.
- Confirm all data operations use the isolated Neon preview branch.
- Keep Vercel available until these checks pass. Do not switch the production domain or merge this branch into `main` before review.

## Free plan note

Netlify's Free plan currently includes 300 credits/month with a hard limit. Monitor usage in the Netlify dashboard; usage stops at the free allowance rather than automatically charging on that plan.
