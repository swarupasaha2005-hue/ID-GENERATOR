import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getValidAccessToken } from "../../_lib/session";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = await getValidAccessToken(req, res);
  res.status(200).json({ connected: Boolean(token) });
}
