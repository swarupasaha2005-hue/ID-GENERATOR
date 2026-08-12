import type { VercelRequest, VercelResponse } from "@vercel/node";
import { appendSetCookie, clearCookie, parseCookies, serializeCookie } from "./cookies";
import { decrypt, encrypt } from "./crypto";
import { refreshAccessToken, type XTokenSet } from "./xClient";

const SESSION_COOKIE = "x_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export function readSession(req: VercelRequest): XTokenSet | null {
  const raw = parseCookies(req)[SESSION_COOKIE];
  if (!raw) return null;
  try {
    return JSON.parse(decrypt(raw)) as XTokenSet;
  } catch {
    return null;
  }
}

export function writeSession(res: VercelResponse, tokens: XTokenSet) {
  appendSetCookie(res, serializeCookie(SESSION_COOKIE, encrypt(JSON.stringify(tokens)), { maxAge: SESSION_MAX_AGE }));
}

export function clearSession(res: VercelResponse) {
  appendSetCookie(res, clearCookie(SESSION_COOKIE));
}

// Access tokens expire in ~2h; transparently refresh (and rewrite the
// rotated refresh token) so the user doesn't have to reauthorize each share.
export async function getValidAccessToken(req: VercelRequest, res: VercelResponse): Promise<string | null> {
  const session = readSession(req);
  if (!session) return null;
  if (Date.now() < session.expiresAt - 60_000) {
    return session.accessToken;
  }
  try {
    const refreshed = await refreshAccessToken(session.refreshToken);
    writeSession(res, refreshed);
    return refreshed.accessToken;
  } catch {
    clearSession(res);
    return null;
  }
}
