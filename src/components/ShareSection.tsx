import { useCallback, useState } from "react";
import type { CardTemplate } from "../frameConfig";
import type { Adjustment, CardText } from "../lib/composite";
import { renderFrameBlob, triggerBlobDownload } from "../lib/exportFrame";
import type { LoadedPhoto } from "../lib/loadImage";
import { assertHashtagPresent, REQUIRED_HASHTAG, SHARE_COPY } from "../shareConfig";

interface ShareSectionProps {
  cardImage: HTMLImageElement | null;
  photo: LoadedPhoto | null;
  adjustment: Adjustment;
  template: CardTemplate;
  text?: CardText;
  downloadFilename: string;
  onError: (message: string) => void;
}

async function copyToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

export function ShareSection({ cardImage, photo, adjustment, template, text, downloadFilename, onError }: ShareSectionProps) {
  const [busy, setBusy] = useState<"x" | "linkedin" | "instagram" | null>(null);
  const [notice, setNotice] = useState("");

  const handleXShare = useCallback(() => {
    assertHashtagPresent(SHARE_COPY.x);
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(SHARE_COPY.x)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const handleLinkedInShare = useCallback(async () => {
    assertHashtagPresent(SHARE_COPY.linkedin);
    setBusy("linkedin");
    setNotice("");
    try {
      // LinkedIn's share endpoint only accepts a URL — it does not support a
      // pre-filled caption, so we copy the promotional copy for the user to
      // paste in manually and open the share dialog for the current page.
      const copied = await copyToClipboard(SHARE_COPY.linkedin);
      const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`;
      window.open(shareUrl, "_blank", "noopener,noreferrer");
      setNotice(
        copied
          ? "Caption copied! LinkedIn doesn't support pre-filled captions, so paste it into your post."
          : "LinkedIn doesn't support pre-filled captions. Copy this caption and paste it into your post: " +
              SHARE_COPY.linkedin
      );
    } finally {
      setBusy(null);
    }
  }, []);

  const handleInstagramShare = useCallback(async () => {
    if (!cardImage || !photo) return;
    assertHashtagPresent(SHARE_COPY.instagram);
    setBusy("instagram");
    setNotice("");
    try {
      const blob = await renderFrameBlob(cardImage, photo, adjustment, template, text);
      triggerBlobDownload(blob, downloadFilename);
      const copied = await copyToClipboard(SHARE_COPY.instagram);
      setNotice(
        copied
          ? "Caption copied! Your frame has been downloaded. Upload it to Instagram and paste the caption."
          : "Your frame has been downloaded. Upload it to Instagram and use this caption: " + SHARE_COPY.instagram
      );
    } catch {
      onError("Couldn't prepare your Instagram share. Please try again.");
    } finally {
      setBusy(null);
    }
  }, [cardImage, photo, adjustment, template, text, downloadFilename, onError]);

  const disabled = !photo;

  return (
    <section className="share" aria-labelledby="share-heading">
      <h2 id="share-heading" className="share__heading">
        Share your Goa moment
      </h2>

      <div className="share__buttons">
        <button
          type="button"
          className="share-btn share-btn--x"
          onClick={handleXShare}
          disabled={disabled}
          aria-label="Share on X"
        >
          𝕏 Share
        </button>
        <button
          type="button"
          className="share-btn share-btn--linkedin"
          onClick={handleLinkedInShare}
          disabled={disabled || busy === "linkedin"}
          aria-label="Share on LinkedIn"
        >
          {busy === "linkedin" ? "Preparing…" : "LinkedIn"}
        </button>
        <button
          type="button"
          className="share-btn share-btn--instagram"
          onClick={handleInstagramShare}
          disabled={disabled || busy === "instagram"}
          aria-label="Share on Instagram"
        >
          {busy === "instagram" ? "Preparing…" : "Instagram"}
        </button>
      </div>

      <a
        className="share__instagram-link"
        href="https://www.instagram.com/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Open Instagram
      </a>

      <p className="share__hashtag">{REQUIRED_HASHTAG}</p>

      <div role="status" aria-live="polite" className={notice ? "share__notice" : "visually-hidden"}>
        {notice}
      </div>
    </section>
  );
}
