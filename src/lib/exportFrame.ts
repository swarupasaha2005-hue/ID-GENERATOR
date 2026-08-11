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
