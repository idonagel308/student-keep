import { prisma } from "@/lib/prisma";
import { decryptToken, encryptToken, isEncrypted, isEncryptionConfigured } from "@/lib/google/tokenCrypto";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";

/** Short-lived cookie carrying the CSRF state value between /connect and /callback. */
export const GOOGLE_OAUTH_STATE_COOKIE = "__Host-google_oauth_state";

// calendar.events (not the broader "calendar" scope, which also grants
// calendar *settings* access nothing here needs) + tasks (full read/write —
// tasks.readonly isn't enough since this creates/updates/deletes).
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/tasks",
].join(" ");

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

const REQUIRED_ENV = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "GOOGLE_TOKEN_ENCRYPTION_KEY",
] as const;

/**
 * Name of the first environment variable Google sync needs but the server
 * doesn't have, or null when it's fully configured. Checked before sending a
 * user to Google so a missing setting shows a clear message instead of a
 * crash or a silent bounce back to the app.
 */
export function getGoogleSetupProblem(): string | null {
  return REQUIRED_ENV.find((name) => !process.env[name]) ?? null;
}

/** Builds Google's OAuth authorization URL for the "connect" redirect. */
export function getConnectUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: requireEnv("GOOGLE_CLIENT_ID"),
    redirect_uri: requireEnv("GOOGLE_REDIRECT_URI"),
    response_type: "code",
    scope: SCOPES,
    // Without this, Google never issues a refresh token — only a
    // short-lived access token.
    access_type: "offline",
    // Google only returns a refresh token on the *first* consent grant
    // unless the consent screen is forced again; without this,
    // reconnecting after a disconnect silently fails to produce a new one.
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
};

async function postToken(body: URLSearchParams): Promise<TokenResponse> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    // Truncated: this message ends up in server logs.
    const text = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`Google token request failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function exchangeCodeForTokens(code: string) {
  return postToken(
    new URLSearchParams({
      code,
      client_id: requireEnv("GOOGLE_CLIENT_ID"),
      client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
      redirect_uri: requireEnv("GOOGLE_REDIRECT_URI"),
      grant_type: "authorization_code",
    })
  );
}

export async function refreshAccessToken(refreshToken: string) {
  return postToken(
    new URLSearchParams({
      refresh_token: refreshToken,
      client_id: requireEnv("GOOGLE_CLIENT_ID"),
      client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
      grant_type: "refresh_token",
    })
  );
}

/** True once an access token's cached expiry is close enough to worry about. */
export function isTokenExpired(expiry: Date | null, now: Date = new Date()): boolean {
  if (!expiry) return true;
  // 60s buffer so a token that's valid-but-about-to-expire mid-request
  // doesn't get used and rejected by Google.
  return expiry.getTime() - now.getTime() < 60_000;
}

type GoogleUser = {
  id: string;
  googleRefreshToken: string | null;
  googleAccessToken: string | null;
  googleAccessTokenExpiry: Date | null;
};

/**
 * The function every sync call goes through. Returns a valid access token,
 * refreshing and persisting a new one first if the cached one is missing or
 * expired. Returns null if the user isn't connected at all.
 */
export async function getValidAccessToken(user: GoogleUser): Promise<string | null> {
  if (!user.googleRefreshToken) return null;

  if (user.googleAccessToken && !isTokenExpired(user.googleAccessTokenExpiry)) {
    return decryptToken(user.googleAccessToken);
  }

  const refreshToken = decryptToken(user.googleRefreshToken);
  const { access_token, expires_in } = await refreshAccessToken(refreshToken);
  const expiry = new Date(Date.now() + expires_in * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      googleAccessToken: encryptToken(access_token),
      googleAccessTokenExpiry: expiry,
      // Upgrade a token saved as plain text before encryption was enabled.
      ...(isEncryptionConfigured() && !isEncrypted(user.googleRefreshToken)
        ? { googleRefreshToken: encryptToken(refreshToken) }
        : {}),
    },
  });

  return access_token;
}

/**
 * Tells Google to invalidate the grant, so the app also disappears from the
 * user's "Third-party access" list. Best-effort: the caller clears its own
 * copy of the token regardless, so a failure here is only logged.
 */
export async function revokeGoogleToken(storedRefreshToken: string): Promise<void> {
  try {
    const res = await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: decryptToken(storedRefreshToken) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[google] token revoke returned ${res.status}`);
  } catch (err) {
    console.error("[google] token revoke failed:", err);
  }
}
