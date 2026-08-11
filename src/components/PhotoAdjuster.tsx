interface PhotoAdjusterProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onNudge: (dx: number, dy: number) => void;
  onReset: () => void;
  disabled?: boolean;
}

const NUDGE = 12;

export function PhotoAdjuster({ zoom, onZoomChange, onNudge, onReset, disabled }: PhotoAdjusterProps) {
  return (
    <div className="adjuster" aria-label="Adjust your photo">
      <div className="adjuster__row">
        <label htmlFor="zoom-slider" className="adjuster__label">
          Zoom
        </label>
        <input
          id="zoom-slider"
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          disabled={disabled}
          onChange={(e) => onZoomChange(Number(e.target.value))}
        />
      </div>

      <div className="adjuster__row adjuster__row--pad">
        <span className="adjuster__label">Move</span>
        <div className="adjuster__dpad" role="group" aria-label="Move photo">
          <span />
          <button type="button" aria-label="Move photo up" disabled={disabled} onClick={() => onNudge(0, -NUDGE)}>
            ↑
          </button>
          <span />
          <button type="button" aria-label="Move photo left" disabled={disabled} onClick={() => onNudge(-NUDGE, 0)}>
            ←
          </button>
          <button type="button" aria-label="Reset photo position and zoom" disabled={disabled} onClick={onReset} className="adjuster__reset">
            Reset
          </button>
          <button type="button" aria-label="Move photo right" disabled={disabled} onClick={() => onNudge(NUDGE, 0)}>
            →
          </button>
          <span />
          <button type="button" aria-label="Move photo down" disabled={disabled} onClick={() => onNudge(0, NUDGE)}>
            ↓
          </button>
          <span />
        </div>
      </div>
      <p className="adjuster__tip">Tip: drag your photo directly on the card to reposition it.</p>
    </div>
  );
}
