import { useEffect, useRef } from "react";
import type { CardTemplate } from "../frameConfig";
import type { Adjustment, CardText } from "../lib/composite";
import { drawFrame } from "../lib/composite";
import type { LoadedPhoto } from "../lib/loadImage";

interface FramePreviewProps {
  cardImage: HTMLImageElement | null;
  photo: LoadedPhoto | null;
  adjustment: Adjustment;
  onAdjustmentChange: (next: Adjustment, kind: "drag") => void;
  template: CardTemplate;
  text?: CardText;
  emptyHint?: string;
}

const PREVIEW_SCALE = 1; // preview canvas rendered at native card resolution, CSS scales it down

export function FramePreview({
  cardImage,
  photo,
  adjustment,
  onAdjustmentChange,
  template,
  text,
  emptyHint = "Upload a photo to frame it",
}: FramePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragState = useRef<{ startX: number; startY: number; origin: Adjustment } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cardImage) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawFrame(ctx, cardImage, photo?.element ?? null, photo?.width ?? 0, photo?.height ?? 0, adjustment, PREVIEW_SCALE, template, text);
  }, [cardImage, photo, adjustment, template, text]);

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!photo) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    dragState.current = { startX: e.clientX, startY: e.clientY, origin: adjustment };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragState.current || !photo) return;
    const scale = template.width / canvasRef.current!.getBoundingClientRect().width;
    const dx = (e.clientX - dragState.current.startX) * scale;
    const dy = (e.clientY - dragState.current.startY) * scale;
    onAdjustmentChange(
      { ...dragState.current.origin, offsetX: dragState.current.origin.offsetX + dx, offsetY: dragState.current.origin.offsetY + dy },
      "drag"
    );
  }

  function handlePointerUp() {
    dragState.current = null;
  }

  return (
    <div className="frame-preview">
      <canvas
        ref={canvasRef}
        width={template.width * PREVIEW_SCALE}
        height={template.height * PREVIEW_SCALE}
        className={`frame-preview__canvas ${photo ? "frame-preview__canvas--draggable" : ""}`}
        role="img"
        aria-label={
          photo
            ? "Preview of your photo framed inside the Hacker House Goa card"
            : "Hacker House Goa card with an empty circular photo placeholder"
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      {!photo && (
        <div className="frame-preview__hint" style={placeholderHintStyle(template)}>
          {emptyHint}
        </div>
      )}
    </div>
  );
}

function placeholderHintStyle(template: CardTemplate): React.CSSProperties {
  const { placeholder } = template;
  const leftPct = (placeholder.cx / template.width) * 100;
  const topPct = (placeholder.cy / template.height) * 100;
  const widthPct = ((placeholder.r * 1.5) / template.width) * 100;
  return {
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    transform: "translate(-50%, -50%)",
    textAlign: "center",
  };
}
