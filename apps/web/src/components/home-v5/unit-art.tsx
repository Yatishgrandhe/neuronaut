/* Purpose-made illustrations for the unit cards, drawn in the v5 palette only (flat fills, no
   gradients). Decorative: the card's title says what the unit is. */

const INK = "#14171c";
const COBALT = "#2b3fd6";
const ORANGE = "#ff5a1f";
const LINE = "#aeb6cc";
const SHADE = "#121633";

/** Unit 2, Using AI Well: a prompt, an answer with its claims ticked off, and a magnifier on the one to check. */
export function ToolkitArt() {
  return (
    <svg className="h5-unit-svg" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="400" height="250" fill="#e9ecfd" />
      <circle cx="352" cy="26" r="92" fill={COBALT} opacity="0.12" />
      <g transform="rotate(-5 150 104)">
        <rect x="40" y="46" width="216" height="118" rx="20" fill={SHADE} opacity="0.1" transform="translate(0 8)" />
        <rect x="40" y="46" width="216" height="118" rx="20" fill="#fff" />
        <rect x="62" y="68" width="92" height="12" rx="6" fill={INK} />
        <rect x="62" y="94" width="168" height="9" rx="4.5" fill={LINE} />
        <rect x="62" y="112" width="136" height="9" rx="4.5" fill={LINE} />
        <rect x="62" y="134" width="72" height="18" rx="9" fill={COBALT} />
      </g>
      <g transform="rotate(4 282 160)">
        <rect x="188" y="108" width="180" height="116" rx="20" fill={SHADE} opacity="0.1" transform="translate(0 8)" />
        <rect x="188" y="108" width="180" height="116" rx="20" fill="#fff" />
        <circle cx="214" cy="136" r="10" fill={COBALT} />
        <path d="M209 136l4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="234" y="131" width="108" height="9" rx="4.5" fill={LINE} />
        <circle cx="214" cy="166" r="10" fill={COBALT} />
        <path d="M209 166l4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="234" y="161" width="84" height="9" rx="4.5" fill={LINE} />
        <circle cx="214" cy="196" r="10" fill="none" stroke={ORANGE} strokeWidth="3" />
        <rect x="234" y="191" width="96" height="9" rx="4.5" fill={ORANGE} />
      </g>
      <g transform="rotate(-12 318 74)">
        <circle cx="318" cy="70" r="28" fill="#fff" stroke={INK} strokeWidth="7" />
        <path d="M337 92l20 22" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M307 70h22M318 59v22" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Unit 3, AI Ethics & Integrity: the line, with your own cited work on one side and a copy on the other. */
export function EthicsArt() {
  return (
    <svg className="h5-unit-svg" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="400" height="250" fill="#fff0e8" />
      <circle cx="44" cy="232" r="96" fill={ORANGE} opacity="0.14" />
      <path d="M200 18v214" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
      <g transform="rotate(-4 112 126)">
        <rect x="46" y="50" width="132" height="160" rx="18" fill={SHADE} opacity="0.1" transform="translate(0 8)" />
        <rect x="46" y="50" width="132" height="160" rx="18" fill="#fff" />
        <rect x="66" y="74" width="64" height="12" rx="6" fill={INK} />
        <rect x="66" y="100" width="92" height="8" rx="4" fill={LINE} />
        <rect x="66" y="116" width="76" height="8" rx="4" fill={LINE} />
        <rect x="66" y="132" width="88" height="8" rx="4" fill={LINE} />
        <path d="M68 168c0-8 5-13 12-14v6c-3 1-5 3-5 6h5v12H68zm20 0c0-8 5-13 12-14v6c-3 1-5 3-5 6h5v12H88z" fill={COBALT} />
      </g>
      <circle cx="166" cy="60" r="22" fill={COBALT} />
      <path d="M156 60l7 7 13-15" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(5 290 130)">
        <rect x="226" y="54" width="132" height="160" rx="18" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="7 8" />
        <rect x="246" y="78" width="64" height="12" rx="6" fill={LINE} />
        <rect x="246" y="104" width="92" height="8" rx="4" fill={LINE} />
        <rect x="246" y="120" width="76" height="8" rx="4" fill={LINE} />
        <rect x="246" y="136" width="88" height="8" rx="4" fill={LINE} />
      </g>
      <circle cx="346" cy="186" r="22" fill={ORANGE} />
      <path d="M338 178l16 16M354 178l-16 16" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}
