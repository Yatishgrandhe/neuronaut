import { CalendarCheck, Footprints, GraduationCap, Repeat2, Route, ScanSearch, ShieldCheck, Star, type LucideIcon } from "lucide-react";
import type { BadgeDef } from "@neuronaut/core";

const ICONS: Record<BadgeDef["glyph"], LucideIcon> = {
  spark: Footprints,
  path: Route,
  shield: ShieldCheck,
  flame: CalendarCheck,
  loop: Repeat2,
  star: Star,
  cap: GraduationCap,
  lens: ScanSearch,
};

/** A rubber-stamp badge: an ink ring when earned, a dashed graphite ring when not. Decorative; the name sits beside it. */
export function BadgeGlyph({ glyph, earned, size = 56 }: { glyph: BadgeDef["glyph"]; earned: boolean; size?: number }) {
  const Icon = ICONS[glyph];
  return (
    <span className="stamp" data-earned={earned} style={{ width: size, height: size }}>
      <Icon aria-hidden strokeWidth={2} size={Math.round(size * 0.46)} />
    </span>
  );
}
