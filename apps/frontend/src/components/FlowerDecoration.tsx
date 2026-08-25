/**
 * FlowerDecoration — a botanical flower illustration SVG.
 * Soft salmon/coral petals, warm centre, green stem and leaves.
 * Matches the reference screenshot decorative flower motif.
 */
export function FlowerDecoration({
  className = "",
  opacity = 1,
}: {
  className?: string;
  opacity?: number;
}) {
  return (
    <svg
      viewBox="0 0 160 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="fg-petal" cx="50%" cy="65%" r="55%">
          <stop offset="0%" stopColor="#E89888" />
          <stop offset="100%" stopColor="#F8CABB" />
        </radialGradient>
        <radialGradient id="fg-centre-outer" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F0A860" />
          <stop offset="100%" stopColor="#D88040" />
        </radialGradient>
        <radialGradient id="fg-centre-inner" cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#E09040" />
          <stop offset="100%" stopColor="#C07028" />
        </radialGradient>
      </defs>

      {/* Stem */}
      <path
        d="M80 156 C79 182 80 212 80 258"
        stroke="#7A9E6A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Leaf right */}
      <path
        d="M81 190 C92 178 112 176 116 186 C120 196 102 204 81 190Z"
        fill="#80A46E"
        opacity="0.85"
      />

      {/* Leaf left */}
      <path
        d="M79 220 C68 208 48 207 44 217 C40 227 58 234 79 220Z"
        fill="#80A46E"
        opacity="0.85"
      />

      {/* Petals — 5, rotated around centre (80, 104) */}
      {[0, 72, 144, 216, 288].map((angle) => (
        <g key={angle} transform={`rotate(${angle},80,104)`}>
          <path
            d="M80 104 C64 80 62 54 80 38 C98 54 96 80 80 104Z"
            fill="url(#fg-petal)"
            opacity="0.92"
          />
        </g>
      ))}

      {/* Centre glow */}
      <circle cx="80" cy="104" r="22" fill="url(#fg-centre-outer)" />
      <circle cx="80" cy="104" r="14" fill="url(#fg-centre-inner)" opacity="0.8" />
      {/* Centre dots */}
      {[[-4, -3], [4, -5], [0, 4], [-5, 4], [5, 3]].map(([dx, dy], i) => (
        <circle key={i} cx={80 + dx} cy={104 + dy} r="1.8" fill="#A06030" opacity="0.55" />
      ))}
    </svg>
  );
}
