import { CARD_HEIGHT, CARD_WIDTH } from "../frameConfig";
import { drawFrame, type Adjustment } from "./composite";
import type { LoadedPhoto } from "./loadImage";

export const DOWNLOAD_FILENAME = "framed-in-goa.png";

export async function renderFrameBlob(
  cardImage: HTMLImageElement,
  photo: LoadedPhoto,
  adjustment: Adjustment
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-2d-context");

  drawFrame(ctx, cardImage, photo.element, photo.width, photo.height, adjustment, 1);

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
  if (!blob) throw new Error("toBlob-failed");
  return blob;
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
