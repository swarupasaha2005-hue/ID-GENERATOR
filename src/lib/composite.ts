import { CARD_HEIGHT, CARD_WIDTH, PLACEHOLDER } from "../frameConfig";

export interface Adjustment {
  zoom: number; // 1 = photo just covers the placeholder circle
  offsetX: number; // px, in card-space, positive = move photo right
  offsetY: number; // px, in card-space, positive = move photo down
}

export const DEFAULT_ADJUSTMENT: Adjustment = { zoom: 1, offsetX: 0, offsetY: 0 };

/** Minimum zoom that still guarantees full cover of the circular placeholder. */
export function baseCoverScale(photoW: number, photoH: number) {
  const d = PLACEHOLDER.r * 2;
  return Math.max(d / photoW, d / photoH);
}

/**
 * Draws photo (clipped to the placeholder circle) then the card artwork on top,
 * into a canvas sized to (CARD_WIDTH * outputScale) x (CARD_HEIGHT * outputScale).
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  card: CanvasImageSource,
  photo: CanvasImageSource | null,
  photoW: number,
  photoH: number,
  adjustment: Adjustment,
  outputScale: number
) {
  const w = CARD_WIDTH * outputScale;
  const h = CARD_HEIGHT * outputScale;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (photo) {
    const scale = baseCoverScale(photoW, photoH) * adjustment.zoom;
    const drawW = photoW * scale * outputScale;
    const drawH = photoH * scale * outputScale;
    const cx = (PLACEHOLDER.cx + adjustment.offsetX) * outputScale;
    const cy = (PLACEHOLDER.cy + adjustment.offsetY) * outputScale;

    ctx.save();
    ctx.beginPath();
    ctx.arc(PLACEHOLDER.cx * outputScale, PLACEHOLDER.cy * outputScale, PLACEHOLDER.r * outputScale, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photo, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
  }

  ctx.drawImage(card, 0, 0, w, h);
}

/** Clamp offsets so the photo can never be dragged to reveal a gap inside the circle. */
export function clampAdjustment(
  adjustment: Adjustment,
  photoW: number,
  photoH: number
): Adjustment {
  const zoom = Math.min(Math.max(adjustment.zoom, 1), 4);
  const scale = baseCoverScale(photoW, photoH) * zoom;
  const drawW = photoW * scale;
  const drawH = photoH * scale;
  const maxOffsetX = Math.max(0, (drawW - PLACEHOLDER.r * 2) / 2);
  const maxOffsetY = Math.max(0, (drawH - PLACEHOLDER.r * 2) / 2);
  return {
    zoom,
    offsetX: Math.min(Math.max(adjustment.offsetX, -maxOffsetX), maxOffsetX),
    offsetY: Math.min(Math.max(adjustment.offsetY, -maxOffsetY), maxOffsetY),
  };
}
