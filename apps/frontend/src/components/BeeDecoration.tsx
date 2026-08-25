/**
 * BeeDecoration — a small illustrated bee SVG.
 * Floats gently as a decorative accent near the flower.
 */
export function BeeDecoration({
  className = "",
  size = 56,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 56 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={(size * 48) / 56}
      className={`anim-bee ${className}`}
      aria-hidden="true"
    >
      {/* Wings */}
      <ellipse
        cx="17"
        cy="16"
        rx="14"
        ry="9"
        fill="rgba(220,235,245,0.72)"
        stroke="rgba(160,200,220,0.6)"
        strokeWidth="0.6"
      />
      <ellipse
        cx="39"
        cy="16"
        rx="14"
        ry="9"
        fill="rgba(220,235,245,0.72)"
        stroke="rgba(160,200,220,0.6)"
        strokeWidth="0.6"
      />

      {/* Body */}
      <ellipse cx="28" cy="32" rx="11" ry="13" fill="#E8B830" />
      {/* Stripes */}
      <rect x="17.5" y="26" width="21" height="4" rx="2" fill="#1E1A0E" opacity="0.72" />
      <rect x="17.5" y="33" width="21" height="4" rx="2" fill="#1E1A0E" opacity="0.65" />

      {/* Head */}
      <circle cx="28" cy="19" r="7.5" fill="#E8B830" />
      {/* Eye */}
      <circle cx="31" cy="17" r="2" fill="#1E1A0E" />
      <circle cx="31.8" cy="16.4" r="0.7" fill="white" opacity="0.7" />

      {/* Antennae */}
      <path
        d="M25.5 12.5 C22 7 18 5 16 6.5"
        stroke="#1E1A0E"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M30.5 12.5 C34 7 38 5 40 6.5"
        stroke="#1E1A0E"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="16" cy="6.5" r="1.6" fill="#1E1A0E" />
      <circle cx="40" cy="6.5" r="1.6" fill="#1E1A0E" />

      {/* Stinger tip */}
      <path
        d="M28 45 L26 43 L28 45 L30 43 Z"
        fill="#C09020"
        opacity="0.7"
      />
    </svg>
  );
}
