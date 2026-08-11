import { useCallback, useState } from "react";
import type { CardTemplate } from "../frameConfig";
import type { Adjustment, CardText } from "../lib/composite";
import { renderFrameBlob, triggerBlobDownload } from "../lib/exportFrame";
import type { LoadedPhoto } from "../lib/loadImage";

interface DownloadButtonProps {
  cardImage: HTMLImageElement | null;
  photo: LoadedPhoto | null;
  adjustment: Adjustment;
  template: CardTemplate;
  text?: CardText;
  filename: string;
  label?: string;
  onError: (message: string) => void;
}

export function DownloadButton({ cardImage, photo, adjustment, template, text, filename, label, onError }: DownloadButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleDownload = useCallback(async () => {
    if (!cardImage || !photo) return;
    setIsExporting(true);
    try {
      const blob = await renderFrameBlob(cardImage, photo, adjustment, template, text);
      triggerBlobDownload(blob, filename);
    } catch {
      onError("Couldn't export your card. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }, [cardImage, photo, adjustment, template, text, filename, onError]);

  return (
    <button type="button" className="download-btn" onClick={handleDownload} disabled={!photo || isExporting}>
      {isExporting ? "Preparing…" : (label ?? "Download your frame")}
    </button>
  );
}
