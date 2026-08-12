import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash, randomBytes } from "node:crypto";
import { writeOAuthState } from "../../_lib/oauthState";
import { buildAuthorizeUrl } from "../../_lib/xClient";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const state = randomBytes(16).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");

  writeOAuthState(res, state, codeVerifier);

  res.writeHead(302, { Location: buildAuthorizeUrl(state, codeChallenge) });
  res.end();
}
