import type { VercelRequest, VercelResponse } from "@vercel/node";
import Busboy from "busboy";
import { getValidAccessToken } from "../_lib/session";
import { createTweet, uploadMedia } from "../_lib/xClient";

// Disable Vercel's built-in JSON/urlencoded body parser so we can stream the
// multipart upload straight into busboy without the platform's smaller
// default JSON body-size limit applying.
export const config = { api: { bodyParser: false } };

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // X's current photo upload limit

interface ParsedUpload {
  buffer: Buffer;
  mimeType: string;
  caption: string;
}

function parseMultipart(req: VercelRequest): Promise<ParsedUpload> {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers, limits: { fileSize: MAX_UPLOAD_BYTES } });
    const chunks: Buffer[] = [];
    let mimeType = "image/png";
    let caption = "";
    let fileSeen = false;
    let tooLarge = false;

    bb.on("file", (_name, file, info) => {
      fileSeen = true;
      mimeType = info.mimeType || mimeType;
      file.on("data", (chunk: Buffer) => chunks.push(chunk));
      file.on("limit", () => {
        tooLarge = true;
      });
    });
    bb.on("field", (name, value) => {
      if (name === "caption") caption = value;
    });
    bb.on("error", reject);
    bb.on("finish", () => {
      if (tooLarge) return reject(new Error("file_too_large"));
      if (!fileSeen) return reject(new Error("missing_file"));
      resolve({ buffer: Buffer.concat(chunks), mimeType, caption });
    });
    req.pipe(bb);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const accessToken = await getValidAccessToken(req, res);
  if (!accessToken) {
    res.status(401).json({ error: "not_connected" });
    return;
  }

  let upload: ParsedUpload;
  try {
    upload = await parseMultipart(req);
  } catch (err) {
    const code = err instanceof Error ? err.message : "invalid_upload";
    res.status(400).json({ error: code === "file_too_large" ? "file_too_large" : "invalid_upload" });
    return;
  }

  if (!upload.caption.trim()) {
    res.status(400).json({ error: "missing_caption" });
    return;
  }

  try {
    const mediaId = await uploadMedia(accessToken, upload.buffer, upload.mimeType);
    const tweet = await createTweet(accessToken, upload.caption, mediaId);
    res.status(200).json({ id: tweet.id, url: `https://x.com/i/web/status/${tweet.id}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("media upload failed")) {
      res.status(502).json({ error: "media_upload_failed" });
    } else if (message.includes("post creation failed")) {
      res.status(502).json({ error: "post_failed" });
    } else {
      res.status(502).json({ error: "x_api_failed" });
    }
  }
}
