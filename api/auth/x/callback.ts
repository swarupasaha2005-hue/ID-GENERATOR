import type { VercelRequest, VercelResponse } from "@vercel/node";
import { clearOAuthState, readOAuthState } from "../../_lib/oauthState";
import { writeSession } from "../../_lib/session";
import { exchangeCodeForToken } from "../../_lib/xClient";

function respondToOpener(res: VercelResponse, success: boolean) {
  const payload = JSON.stringify({ type: "x-oauth-complete", success });
  res.setHeader("Content-Type", "text/html");
  res.status(200).send(
    `<!doctype html><html><body><script>
      if (window.opener) { window.opener.postMessage(${payload}, window.location.origin); }
      window.close();
    </script></body></html>`
  );
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { code, state, error } = req.query as Record<string, string | undefined>;
  const stored = readOAuthState(req);
  clearOAuthState(res);

  if (error || !code || !state || !stored || state !== stored.state) {
    respondToOpener(res, false);
    return;
  }

  try {
    const tokens = await exchangeCodeForToken(code, stored.codeVerifier);
    writeSession(res, tokens);
    respondToOpener(res, true);
  } catch {
    respondToOpener(res, false);
  }
}
