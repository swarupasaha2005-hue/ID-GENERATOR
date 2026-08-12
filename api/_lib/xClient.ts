const TOKEN_URL = "https://api.twitter.com/2/oauth2/token";
const AUTHORIZE_URL = "https://twitter.com/i/oauth2/authorize";
const MEDIA_UPLOAD_URL = "https://api.x.com/2/media/upload";
const TWEET_URL = "https://api.x.com/2/tweets";

// media.write is required for the v2 media upload endpoint; offline.access
// gets us a refresh token so the user doesn't have to reauthorize every 2 hours.
export const X_SCOPES = "tweet.read tweet.write users.read offline.access media.write";

export interface XTokenSet {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

export function buildAuthorizeUrl(state: string, codeChallenge: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: requireEnv("X_CLIENT_ID"),
    redirect_uri: requireEnv("X_REDIRECT_URI"),
    scope: X_SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

async function tokenRequest(body: URLSearchParams): Promise<XTokenSet> {
  const clientId = requireEnv("X_CLIENT_ID");
  const clientSecret = requireEnv("X_CLIENT_SECRET");
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basic}`,
    },
    body,
  });
  if (!res.ok) {
    throw new Error(`token request failed (${res.status})`);
  }
  const json = (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
}

export function exchangeCodeForToken(code: string, codeVerifier: string): Promise<XTokenSet> {
  return tokenRequest(
    new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: requireEnv("X_REDIRECT_URI"),
      code_verifier: codeVerifier,
      client_id: requireEnv("X_CLIENT_ID"),
    })
  );
}

export function refreshAccessToken(refreshToken: string): Promise<XTokenSet> {
  return tokenRequest(
    new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: requireEnv("X_CLIENT_ID"),
    })
  );
}

export async function uploadMedia(accessToken: string, buffer: Buffer, mimeType: string): Promise<string> {
  const form = new FormData();
  form.append("media", new Blob([new Uint8Array(buffer)], { type: mimeType }), "card");
  form.append("media_category", "tweet_image");
  const res = await fetch(MEDIA_UPLOAD_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });
  if (!res.ok) {
    throw new Error(`media upload failed (${res.status})`);
  }
  const json = (await res.json()) as { data: { id: string } };
  return json.data.id;
}

export async function createTweet(accessToken: string, text: string, mediaId: string): Promise<{ id: string }> {
  const res = await fetch(TWEET_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text, media: { media_ids: [mediaId] } }),
  });
  if (!res.ok) {
    throw new Error(`post creation failed (${res.status})`);
  }
  const json = (await res.json()) as { data: { id: string } };
  return json.data;
}
