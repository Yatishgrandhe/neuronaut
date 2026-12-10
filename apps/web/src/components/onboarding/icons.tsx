import type { ReactNode } from "react";

/* Purpose-made icons for the setup tiles (and the hero's goal tiles). 32px grid, 2px round strokes
   in the current colour, one orange accent each. Decorative: the label next to them says the same. */

const O = "var(--v5-orange)";

function Svg({ children, size = 32 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      className="v5-icon"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  /* Goals */
  // Three inputs feeding one output: a tiny network.
  how: (
    <>
      <path d="M8 7l14 9M8 16h14M8 25l14-9" />
      <circle cx="7" cy="7" r="3" fill="var(--v5-surface)" />
      <circle cx="7" cy="16" r="3" fill="var(--v5-surface)" />
      <circle cx="7" cy="25" r="3" fill="var(--v5-surface)" />
      <circle cx="24" cy="16" r="4" fill={O} stroke="none" />
    </>
  ),
  // An open book with a pencil across it.
  school: (
    <>
      <path d="M16 9c-3-2-7-2.5-11-2v17c4-.5 8 0 11 2 3-2 7-2.5 11-2V7c-4-.5-8 0-11 2z" />
      <path d="M16 9v17" />
      <path d="M20 13h4M20 17h4" stroke={O} />
    </>
  ),
  // A line with a tick on one side and a cross on the other.
  line: (
    <>
      <path d="M16 4v24" strokeDasharray="3 4" />
      <path d="M4 16l3 3 5-6" />
      <path d="M21 13l6 6M27 13l-6 6" stroke={O} />
    </>
  ),
  // A compass.
  curious: (
    <>
      <circle cx="16" cy="16" r="11.5" />
      <path d="M20.5 11.5l-2.5 6.5-6.5 2.5 2.5-6.5z" fill={O} stroke="none" />
    </>
  ),
  // A question card with one answer picked.
  quiz: (
    <>
      <rect x="4.5" y="5" width="23" height="22" rx="5" />
      <path d="M10 12h12" />
      <circle cx="11" cy="19.5" r="2.5" fill={O} stroke="none" />
      <path d="M17 19.5h5" />
    </>
  ),
  /* AI use: a dial that fills */
  never: (
    <>
      <circle cx="16" cy="16" r="11.5" />
      <path d="M12 16h8" />
    </>
  ),
  sometimes: (
    <>
      <circle cx="16" cy="16" r="11.5" />
      <path d="M16 4.5a11.5 11.5 0 0 1 0 23z" fill={O} stroke="none" />
      <circle cx="16" cy="16" r="11.5" />
    </>
  ),
  daily: (
    <>
      <circle cx="16" cy="16" r="11.5" fill={O} />
      <path d="M11 16.5l3.5 3.5 6.5-7.5" />
    </>
  ),
  /* Daily pace: one, two or three bars */
  pace1: (
    <>
      <rect x="5" y="19" width="6" height="8" rx="2" fill={O} stroke="none" />
      <rect x="13" y="13" width="6" height="14" rx="2" />
      <rect x="21" y="6" width="6" height="21" rx="2" />
    </>
  ),
  pace2: (
    <>
      <rect x="5" y="19" width="6" height="8" rx="2" fill={O} stroke="none" />
      <rect x="13" y="13" width="6" height="14" rx="2" fill={O} stroke="none" />
      <rect x="21" y="6" width="6" height="21" rx="2" />
    </>
  ),
  pace3: (
    <>
      <rect x="5" y="19" width="6" height="8" rx="2" fill={O} stroke="none" />
      <rect x="13" y="13" width="6" height="14" rx="2" fill={O} stroke="none" />
      <rect x="21" y="6" width="6" height="21" rx="2" fill={O} stroke="none" />
    </>
  ),
};

export type TileIconName = keyof typeof ICONS;

export function TileIcon({ name, size }: { name: string; size?: number }) {
  const icon = ICONS[name];
  return icon ? <Svg size={size}>{icon}</Svg> : null;
}
