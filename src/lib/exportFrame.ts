import type { CardTemplate } from "../frameConfig";
import { drawFrame, type Adjustment, type CardText } from "./composite";
import type { LoadedPhoto } from "./loadImage";

export const BUILDER_DOWNLOAD_FILENAME = "hh-goa-2026-card.png";

export async function renderFrameBlob(
  cardImage: HTMLImageElement,
  photo: LoadedPhoto,
  adjustment: Adjustment,
  template: CardTemplate,
  text?: CardText
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = template.width;
  canvas.height = template.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-2d-context");

  drawFrame(ctx, cardImage, photo.element, photo.width, photo.height, adjustment, 1, template, text);

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
  if (!blob) throw new Error("toBlob-failed");
  return blob;
}

const X_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// X currently caps photo uploads around 5MB. Our card PNG is lossless, so if
// it lands over the limit we step down through JPEG quality (visually
// near-identical, same dimensions) rather than shrinking the card itself.
export async function renderFrameForUpload(
  cardImage: HTMLImageElement,
  photo: LoadedPhoto,
  adjustment: Adjustment,
  template: CardTemplate,
  text?: CardText
): Promise<{ blob: Blob; filename: string }> {
  const canvas = document.createElement("canvas");
  canvas.width = template.width;
  canvas.height = template.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-2d-context");
  drawFrame(ctx, cardImage, photo.element, photo.width, photo.height, adjustment, 1, template, text);

  const pngBlob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
  if (!pngBlob) throw new Error("toBlob-failed");
  if (pngBlob.size <= X_MAX_IMAGE_BYTES) {
    return { blob: pngBlob, filename: "hh-goa-2026-card.png" };
  }

  for (const quality of [0.92, 0.85, 0.75]) {
    const jpegBlob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (jpegBlob && jpegBlob.size <= X_MAX_IMAGE_BYTES) {
      return { blob: jpegBlob, filename: "hh-goa-2026-card.jpg" };
    }
  }
  throw new Error("image-too-large");
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
