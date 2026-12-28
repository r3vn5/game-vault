import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

let authInstance: NeonAuthInstance | undefined;

/**
 * Initialize Neon Auth only when a request actually needs authentication.
 * Next.js may import API route modules while collecting build-time page data,
 * when runtime environment variables are not necessarily available.
 */
export function getAuth(): NeonAuthInstance {
  if (authInstance) return authInstance;

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl || !cookieSecret) {
    throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be configured.");
  }

  authInstance = createNeonAuth({
    baseUrl,
    cookies: { secret: cookieSecret },
  });

  return authInstance;
}
