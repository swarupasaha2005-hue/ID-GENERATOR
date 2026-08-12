export class XShareError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function checkXConnected(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/x/status", { credentials: "include" });
    if (!res.ok) return false;
    const json = (await res.json()) as { connected: boolean };
    return json.connected;
  } catch {
    return false;
  }
}

export function connectX(): Promise<void> {
  return new Promise((resolve, reject) => {
    const width = 480;
    const height = 640;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const popup = window.open("/api/auth/x/login", "x-oauth", `width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) {
      reject(new XShareError("popup_blocked", "Please allow pop-ups to connect your X account."));
      return;
    }

    let settled = false;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; success?: boolean };
      if (data?.type !== "x-oauth-complete") return;
      settled = true;
      window.removeEventListener("message", handleMessage);
      window.clearInterval(poll);
      if (data.success) {
        resolve();
      } else {
        reject(new XShareError("oauth_failed", "X authorization failed. Please try again."));
      }
    };
    window.addEventListener("message", handleMessage);

    const poll = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(poll);
        window.removeEventListener("message", handleMessage);
        if (!settled) {
          reject(new XShareError("oauth_cancelled", "X authorization was cancelled."));
        }
      }
    }, 500);
  });
}

interface XShareResult {
  id: string;
  url: string;
}

export function uploadToX(blob: Blob, caption: string, filename: string, onUploadComplete?: () => void): Promise<XShareResult> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("media", blob, filename);
    form.append("caption", caption);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/x/share");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.loaded >= event.total) {
        onUploadComplete?.();
      }
    };
    xhr.onload = () => {
      let body: { error?: string; id?: string; url?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // ignore malformed body, handled by status check below
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.id && body.url) {
        resolve({ id: body.id, url: body.url });
      } else {
        reject(new XShareError(body.error ?? "unknown_error", describeError(body.error)));
      }
    };
    xhr.onerror = () => reject(new XShareError("network_error", "Network error while posting to X."));
    xhr.send(form);
  });
}

function describeError(code?: string): string {
  switch (code) {
    case "not_connected":
      return "Your X connection expired. Please reconnect and try again.";
    case "file_too_large":
      return "Your card image is too large to upload to X.";
    case "media_upload_failed":
      return "X couldn't process the image. Please try again.";
    case "post_failed":
      return "X couldn't create the post. Please try again.";
    case "network_error":
      return "Network error while posting to X.";
    default:
      return "Something went wrong while posting to X.";
  }
}
