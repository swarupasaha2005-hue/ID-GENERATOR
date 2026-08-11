import { useCallback, useState } from "react";
import type { Adjustment } from "../lib/composite";
import { DOWNLOAD_FILENAME, renderFrameBlob, triggerBlobDownload } from "../lib/exportFrame";
import type { LoadedPhoto } from "../lib/loadImage";

interface DownloadButtonProps {
  cardImage: HTMLImageElement | null;
  photo: LoadedPhoto | null;
  adjustment: Adjustment;
  onError: (message: string) => void;
}

export function DownloadButton({ cardImage, photo, adjustment, onError }: DownloadButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleDownload = useCallback(async () => {
    if (!cardImage || !photo) return;
    setIsExporting(true);
    try {
      const blob = await renderFrameBlob(cardImage, photo, adjustment);
      triggerBlobDownload(blob, DOWNLOAD_FILENAME);
    } catch {
      onError("Couldn't export your framed photo. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }, [cardImage, photo, adjustment, onError]);

  return (
    <button type="button" className="download-btn" onClick={handleDownload} disabled={!photo || isExporting}>
      {isExporting ? "Preparing…" : "Download your frame"}
    </button>
  );
}
