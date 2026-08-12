import { useCallback, useRef, useState } from "react";
import type { CardTemplate } from "../frameConfig";
import type { Adjustment, CardText } from "../lib/composite";
import { renderFrameForUpload } from "../lib/exportFrame";
import type { LoadedPhoto } from "../lib/loadImage";
import { checkXConnected, connectX, uploadToX, XShareError } from "../lib/xShare";
import { SHARE_COPY } from "../shareConfig";

interface ShareSectionProps {
  cardImage: HTMLImageElement | null;
  photo: LoadedPhoto | null;
  adjustment: Adjustment;
  template: CardTemplate;
  text?: CardText;
  onError: (message: string) => void;
}

type Stage = "idle" | "connecting" | "preparing" | "uploading" | "posting" | "posted";

const STAGE_LABEL: Record<Stage, string> = {
  idle: "Share on X",
  connecting: "Connecting…",
  preparing: "Preparing…",
  uploading: "Uploading card…",
  posting: "Posting to X…",
  posted: "Posted on X ✓",
};

export function ShareSection({ cardImage, photo, adjustment, template, text, onError }: ShareSectionProps) {
  const [stage, setStage] = useState<Stage>("idle");
  const [postUrl, setPostUrl] = useState<string | null>(null);
  const busyRef = useRef(false);

  const handleXShare = useCallback(async () => {
    if (!cardImage || !photo || busyRef.current) return;
    busyRef.current = true;
    setPostUrl(null);
    try {
      setStage("connecting");
      const connected = await checkXConnected();
      if (!connected) {
        await connectX();
      }

      setStage("preparing");
      const { blob, filename } = await renderFrameForUpload(cardImage, photo, adjustment, template, text);

      setStage("uploading");
      const result = await uploadToX(blob, SHARE_COPY.x, filename, () => setStage("posting"));

      setPostUrl(result.url);
      setStage("posted");
    } catch (err) {
      setStage("idle");
      onError(err instanceof XShareError ? err.message : "Couldn't post to X. Please try again.");
      return;
    } finally {
      busyRef.current = false;
    }
  }, [cardImage, photo, adjustment, template, text, onError]);

  const disabled = !photo || (stage !== "idle" && stage !== "posted");

  return (
    <section className="share" aria-labelledby="share-heading">
      <h2 id="share-heading" className="share__heading">
        Share your Goa card
      </h2>

      <div className="share__buttons">
        <button
          type="button"
          className="share-btn share-btn--x"
          onClick={handleXShare}
          disabled={disabled}
          aria-label="Share on X"
        >
          {STAGE_LABEL[stage]}
        </button>
      </div>

      <div role="status" aria-live="polite" className={stage === "posted" ? "share__notice" : "visually-hidden"}>
        {stage === "posted" && (
          <>
            Your Goa card is live on X! 🌴{" "}
            {postUrl && (
              <a href={postUrl} target="_blank" rel="noopener noreferrer">
                View your post on X
              </a>
            )}
          </>
        )}
      </div>
    </section>
  );
}
