import { useCallback, useRef, useState } from "react";

interface PhotoUploaderProps {
  onFileSelected: (file: File) => void;
  hasPhoto: boolean;
  disabled?: boolean;
}

const ACCEPT = ".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp,image/heic,image/heif";

export function PhotoUploader({ onFileSelected, hasPhoto, disabled }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div
      className={`uploader ${isDragging ? "uploader--dragging" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        id="photo-input"
        className="visually-hidden"
        accept={ACCEPT}
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled}
      />
      <label htmlFor="photo-input" className="uploader__label">
        <span className="uploader__icon" aria-hidden="true">
          🏝️
        </span>
        <span className="uploader__text">
          {hasPhoto ? "Click or drop to replace your photo" : "Click to upload, or drag and drop your photo"}
        </span>
        <span className="uploader__hint">JPG, PNG, WebP, HEIC/HEIF</span>
      </label>
    </div>
  );
}
