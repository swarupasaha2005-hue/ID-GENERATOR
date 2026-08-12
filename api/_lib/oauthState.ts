import type { VercelRequest, VercelResponse } from "@vercel/node";
import { appendSetCookie, clearCookie, parseCookies, serializeCookie } from "./cookies";

const OAUTH_COOKIE = "x_oauth";
const OAUTH_MAX_AGE = 60 * 10;

export function writeOAuthState(res: VercelResponse, state: string, codeVerifier: string) {
  appendSetCookie(res, serializeCookie(OAUTH_COOKIE, JSON.stringify({ state, codeVerifier }), { maxAge: OAUTH_MAX_AGE }));
}

export function readOAuthState(req: VercelRequest): { state: string; codeVerifier: string } | null {
  const raw = parseCookies(req)[OAUTH_COOKIE];
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { state: string; codeVerifier: string };
  } catch {
    return null;
  }
}

export function clearOAuthState(res: VercelResponse) {
  appendSetCookie(res, clearCookie(OAUTH_COOKIE));
}
