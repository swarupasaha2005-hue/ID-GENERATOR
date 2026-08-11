import { useEffect, useRef, useState } from "react";
import cardSrc from "../assets/goa-card-2026.png";
import { BUILDER_TEMPLATE } from "../frameConfig";
import { clampAdjustment, DEFAULT_ADJUSTMENT, type Adjustment, type CardText } from "../lib/composite";
import { BUILDER_DOWNLOAD_FILENAME } from "../lib/exportFrame";
import { ImageLoadError, loadPhotoFile, type LoadedPhoto } from "../lib/loadImage";
import { DownloadButton } from "./DownloadButton";
import { FramePreview } from "./FramePreview";
import { NameRoleForm } from "./NameRoleForm";
import { PhotoAdjuster } from "./PhotoAdjuster";
import { PhotoUploader } from "./PhotoUploader";
import { ShareSection } from "./ShareSection";

export function BuilderIdCardFlow() {
  const [cardImage, setCardImage] = useState<HTMLImageElement | null>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [adjustment, setAdjustment] = useState<Adjustment>(DEFAULT_ADJUSTMENT);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [nameError, setNameError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [generatedText, setGeneratedText] = useState<CardText | null>(null);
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
      setGeneratedText(null);
      setStatusMessage("Photo added. Add your name and role, then generate your card.");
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
    setGeneratedText(null);
    setStatusMessage("Photo removed.");
    setErrorMessage("");
  }

  function updateAdjustment(next: Adjustment) {
    if (!photo) return;
    setAdjustment(clampAdjustment(next, photo.width, photo.height, BUILDER_TEMPLATE));
    // Any further photo adjustment invalidates a previously generated card
    // so the visible preview never drifts from what download/share would export.
    setGeneratedText(null);
  }

  function handleGenerate() {
    const trimmedName = name.trim();
    const trimmedRole = role.trim();
    let hasError = false;
    if (!trimmedName) {
      setNameError("Please enter your name.");
      hasError = true;
    } else {
      setNameError("");
    }
    if (!trimmedRole) {
      setRoleError("Please enter your role or stack.");
      hasError = true;
    } else {
      setRoleError("");
    }
    if (hasError || !photo) return;

    setGeneratedText({ name: trimmedName, role: trimmedRole });
    setStatusMessage("Your HH Goa 2026 card is ready.");
  }

  function handleEditDetails() {
    setGeneratedText(null);
  }

  const canGenerate = !!photo;

  return (
    <>
      <p className="app__tagline">
        {generatedText ? "Your HH Goa 2026 card is ready. 🌴" : "Upload your photo, add your name and role, then generate your card."}
      </p>

      <FramePreview
        cardImage={cardImage}
        photo={photo}
        adjustment={adjustment}
        onAdjustmentChange={updateAdjustment}
        template={BUILDER_TEMPLATE}
        text={generatedText ?? undefined}
        emptyHint="Upload a photo to start your HH Goa 2026 card"
      />

      <div className="app__controls">
        <PhotoUploader onFileSelected={handleFileSelected} hasPhoto={!!photo} disabled={isLoading} />

        {photo && (
          <>
            <PhotoAdjuster
              zoom={adjustment.zoom}
              onZoomChange={(zoom) => updateAdjustment({ ...adjustment, zoom })}
              onNudge={(dx, dy) => updateAdjustment({ ...adjustment, offsetX: adjustment.offsetX + dx, offsetY: adjustment.offsetY + dy })}
              onReset={() => updateAdjustment(DEFAULT_ADJUSTMENT)}
            />

            <NameRoleForm
              name={name}
              role={role}
              onNameChange={(v) => {
                setName(v);
                if (generatedText) setGeneratedText(null);
              }}
              onRoleChange={(v) => {
                setRole(v);
                if (generatedText) setGeneratedText(null);
              }}
              nameError={nameError}
              roleError={roleError}
            />

            <div className="app__actions">
              <button type="button" className="remove-btn" onClick={handleRemovePhoto}>
                Remove photo
              </button>
              {generatedText ? (
                <button type="button" className="remove-btn" onClick={handleEditDetails}>
                  Edit details
                </button>
              ) : (
                <button type="button" className="download-btn" onClick={handleGenerate} disabled={!canGenerate}>
                  Generate
                </button>
              )}
            </div>

            {generatedText && (
              <>
                <div className="app__actions">
                  <DownloadButton
                    cardImage={cardImage}
                    photo={photo}
                    adjustment={adjustment}
                    template={BUILDER_TEMPLATE}
                    text={generatedText}
                    filename={BUILDER_DOWNLOAD_FILENAME}
                    label="Download your card"
                    onError={setErrorMessage}
                  />
                </div>

                <ShareSection
                  cardImage={cardImage}
                  photo={photo}
                  adjustment={adjustment}
                  template={BUILDER_TEMPLATE}
                  text={generatedText}
                  downloadFilename={BUILDER_DOWNLOAD_FILENAME}
                  onError={setErrorMessage}
                />
              </>
            )}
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
    </>
  );
}
