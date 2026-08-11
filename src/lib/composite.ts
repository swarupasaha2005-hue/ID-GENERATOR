import type { CardTemplate, TextFieldsStyle, TextRowStyle } from "../frameConfig";

export interface Adjustment {
  zoom: number; // 1 = photo just covers the placeholder circle
  offsetX: number; // px, in card-space, positive = move photo right
  offsetY: number; // px, in card-space, positive = move photo down
}

export const DEFAULT_ADJUSTMENT: Adjustment = { zoom: 1, offsetX: 0, offsetY: 0 };

export interface CardText {
  name: string;
  role: string;
}

/** Minimum zoom that still guarantees full cover of the circular placeholder. */
export function baseCoverScale(photoW: number, photoH: number, template: CardTemplate) {
  const d = template.placeholder.r * 2;
  return Math.max(d / photoW, d / photoH);
}

/**
 * Draws "LABEL   value" rows where every row's value starts at the same X —
 * determined from the widest label (NAME vs ROLE, same font) — so the two
 * values line up vertically regardless of label text length. Label and
 * value share one font config (family/weight/style/size) so all four pieces
 * of text belong to the same typography system.
 */
function drawIdFieldRows(
  ctx: CanvasRenderingContext2D,
  text: { name: string; role: string },
  tf: TextFieldsStyle,
  outputScale: number
) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const infoFont = (size: number) => `${tf.fontStyle} ${tf.fontWeight} ${size * outputScale}px ${tf.fontFamily}`;

  ctx.font = infoFont(tf.fontSize);
  const labelX = tf.x * outputScale;
  const maxLabelWidth = Math.max(ctx.measureText(tf.name.label).width, ctx.measureText(tf.role.label).width);
  const valueX = labelX + maxLabelWidth + tf.gap * outputScale;
  const maxValueWidth = Math.max(20, tf.rightEdge * outputScale - valueX);
  const minFontSize = Math.min(tf.name.minFontSize, tf.role.minFontSize);

  // All four pieces of text (NAME, name, ROLE, role) share one font size —
  // shrink it as a whole, if needed, so the longest value still fits.
  let fontSize = tf.fontSize;
  while (fontSize > minFontSize) {
    ctx.font = infoFont(fontSize);
    const widest = Math.max(ctx.measureText(text.name).width, ctx.measureText(text.role).width);
    if (widest <= maxValueWidth) break;
    fontSize -= 1;
  }
  ctx.font = infoFont(fontSize);
  ctx.fillStyle = tf.color;

  function row(value: string, field: TextRowStyle) {
    if (!value) return;
    const y = field.y * outputScale;
    ctx.fillText(field.label, labelX, y);
    ctx.fillText(value, valueX, y);
  }

  row(text.name, tf.name);
  row(text.role, tf.role);
}

/**
 * Draws photo (clipped to the placeholder circle), then the card artwork on
 * top, then (for templates that define them) the name/role text fields.
 * Into a canvas sized to (template.width * outputScale) x (template.height * outputScale).
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  card: CanvasImageSource,
  photo: CanvasImageSource | null,
  photoW: number,
  photoH: number,
  adjustment: Adjustment,
  outputScale: number,
  template: CardTemplate,
  text?: CardText
) {
  const w = template.width * outputScale;
  const h = template.height * outputScale;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const { placeholder } = template;

  if (photo) {
    const scale = baseCoverScale(photoW, photoH, template) * adjustment.zoom;
    const drawW = photoW * scale * outputScale;
    const drawH = photoH * scale * outputScale;
    const cx = (placeholder.cx + adjustment.offsetX) * outputScale;
    const cy = (placeholder.cy + adjustment.offsetY) * outputScale;

    ctx.save();
    ctx.beginPath();
    ctx.arc(placeholder.cx * outputScale, placeholder.cy * outputScale, placeholder.r * outputScale, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(photo, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
  }

  ctx.drawImage(card, 0, 0, w, h);

  if (template.textFields && text) {
    drawIdFieldRows(ctx, text, template.textFields, outputScale);
  }
}

/** Clamp offsets so the photo can never be dragged to reveal a gap inside the circle. */
export function clampAdjustment(
  adjustment: Adjustment,
  photoW: number,
  photoH: number,
  template: CardTemplate
): Adjustment {
  const zoom = Math.min(Math.max(adjustment.zoom, 1), 4);
  const scale = baseCoverScale(photoW, photoH, template) * zoom;
  const drawW = photoW * scale;
  const drawH = photoH * scale;
  const maxOffsetX = Math.max(0, (drawW - template.placeholder.r * 2) / 2);
  const maxOffsetY = Math.max(0, (drawH - template.placeholder.r * 2) / 2);
  return {
    zoom,
    offsetX: Math.min(Math.max(adjustment.offsetX, -maxOffsetX), maxOffsetX),
    offsetY: Math.min(Math.max(adjustment.offsetY, -maxOffsetY), maxOffsetY),
  };
}
