import { useEffect, useRef, useState } from "react";
import "./App.css";
import cardSrc from "./assets/goa-card.png";
import { PhotoUploader } from "./components/PhotoUploader";
import { FramePreview } from "./components/FramePreview";
import { PhotoAdjuster } from "./components/PhotoAdjuster";
import { DownloadButton } from "./components/DownloadButton";
import { ShareSection } from "./components/ShareSection";
import { ImageLoadError, loadPhotoFile, type LoadedPhoto } from "./lib/loadImage";
import { clampAdjustment, DEFAULT_ADJUSTMENT, type Adjustment } from "./lib/composite";

export default function App() {
  const [cardImage, setCardImage] = useState<HTMLImageElement | null>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [adjustment, setAdjustment] = useState<Adjustment>(DEFAULT_ADJUSTMENT);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setCardImage(img);
    img.src = cardSrc;
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  async function handleFileSelected(file: File) {
    setErrorMessage("");
    setIsLoading(true);
    setStatusMessage("Loading your photo…");
    try {
      const loaded = await loadPhotoFile(file);
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = loaded.objectUrl;
      setPhoto(loaded);
      setAdjustment(DEFAULT_ADJUSTMENT);
      setStatusMessage("Your Goa moment is framed.");
    } catch (err) {
      const message = err instanceof ImageLoadError ? err.friendlyMessage : "That image couldn't be loaded. Try another photo.";
      setErrorMessage(message);
      setStatusMessage("");
    } finally {
      setIsLoading(false);
    }
  }

  function handleRemovePhoto() {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setPhoto(null);
    setAdjustment(DEFAULT_ADJUSTMENT);
    setStatusMessage("Photo removed.");
    setErrorMessage("");
  }

  function updateAdjustment(next: Adjustment) {
    if (!photo) return;
    setAdjustment(clampAdjustment(next, photo.width, photo.height));
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1>Hacker House Goa — Photo Frame</h1>
        <p className="app__tagline">
          {photo ? "Your Goa moment is framed. 🌴" : "Frame your Goa moment. Upload a photo to frame it."}
        </p>
      </header>

      <main className="app__main">
        <FramePreview cardImage={cardImage} photo={photo} adjustment={adjustment} onAdjustmentChange={updateAdjustment} />

        <div className="app__controls">
          <PhotoUploader onFileSelected={handleFileSelected} hasPhoto={!!photo} disabled={isLoading} />

          {photo && (
            <>
              <PhotoAdjuster
                zoom={adjustment.zoom}
                onZoomChange={(zoom) => updateAdjustment({ ...adjustment, zoom })}
                onNudge={(dx, dy) => updateAdjustment({ ...adjustment, offsetX: adjustment.offsetX + dx, offsetY: adjustment.offsetY + dy })}
                onReset={() => setAdjustment(DEFAULT_ADJUSTMENT)}
              />
              <div className="app__actions">
                <button type="button" className="remove-btn" onClick={handleRemovePhoto}>
                  Remove photo
                </button>
                <DownloadButton cardImage={cardImage} photo={photo} adjustment={adjustment} onError={setErrorMessage} />
              </div>

              <ShareSection cardImage={cardImage} photo={photo} adjustment={adjustment} onError={setErrorMessage} />
            </>
          )}

          <p className="app__privacy">Your photo stays on your device.</p>

          <div role="status" aria-live="polite" className="visually-hidden">
            {statusMessage}
          </div>
          {errorMessage && (
            <div role="alert" className="app__error">
              {errorMessage}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
