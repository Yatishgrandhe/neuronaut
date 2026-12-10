import { Pip, type PipPose } from "../Pip";

/**
 * Pip as a die-cut sticker: flat orange body, ink outline, white sticker border and a small hard
 * shadow. Use at most one per viewport. Decorative unless `label` is given.
 */
export function PipSticker({
  size = 96,
  pose = "idle",
  rotate = -4,
  lookAtCursor,
  label,
  className = "",
}: {
  size?: number;
  pose?: PipPose;
  rotate?: number;
  lookAtCursor?: boolean;
  label?: string;
  className?: string;
}) {
  // 6px border and 3px outline at full size; thinner on tiny stickers (the 28px nav mark) so Pip stays readable.
  const border = size >= 72 ? 6 : Math.max(2, Math.round(size / 14));
  const outline = size >= 72 ? 3 : 1.5;
  return (
    <span className={`pip-sticker ${className}`} style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}>
      <Pip pose={pose} size={size} sticker={{ border, outline }} lookAtCursor={lookAtCursor} label={label} />
    </span>
  );
}
