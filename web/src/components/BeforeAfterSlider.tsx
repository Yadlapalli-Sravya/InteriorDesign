import React, { useCallback, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  aspectClass?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original Sketch",
  afterLabel = "AI Photorealistic Interior",
  aspectClass = "aspect-[4/3] sm:aspect-square",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<number>(52);
  const [dragging, setDragging] = useState<boolean>(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="slider"
      aria-label="Before and after comparison slider"
      aria-valuemin={4}
      aria-valuemax={96}
      aria-valuenow={Math.round(position)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setPosition((p) => Math.max(4, p - 4));
        if (e.key === "ArrowRight") setPosition((p) => Math.min(96, p + 4));
      }}
      className={`relative w-full ${aspectClass} select-none overflow-hidden rounded-2xl border border-sand-200 bg-ivory-200 shadow-editorial cursor-ew-resize touch-none`}
    >
      {/* After (Full Background) */}
      <img
        src={afterUrl}
        alt={afterLabel}
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Before (Clipped Overlay) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          draggable={false}
          className="h-full w-full object-cover bg-ivory-100"
        />
      </div>

      {/* Labels */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 rounded-full border border-white/30 bg-charcoal-950/70 px-3 py-1 text-xs font-medium tracking-wide text-ivory-50 backdrop-blur-md">
        {beforeLabel}
      </div>
      <div className="pointer-events-none absolute top-3.5 right-3.5 z-10 rounded-full border border-white/30 bg-bronze-600/85 px-3 py-1 text-xs font-medium tracking-wide text-ivory-50 backdrop-blur-md">
        {afterLabel}
      </div>

      {/* Divider Line & Handle */}
      <div
        className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.35)]"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-charcoal-900 text-ivory-50 shadow-lg">
          <MoveHorizontal className="h-4 w-4 text-bronze-400" />
        </div>
      </div>
    </div>
  );
};
