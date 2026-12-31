// Original artwork: a simplified Riyadh-style skyline whose towers grow in.
const TOWERS = [
  // x, width, height
  [0, 70, 70], [78, 48, 120], [134, 62, 92], [204, 40, 160], [300, 56, 110],
  [364, 84, 76], [520, 52, 140], [580, 70, 96], [720, 46, 170], [774, 66, 104],
  [848, 90, 68], [1010, 50, 150], [1068, 72, 90], [1148, 52, 118],
] as const;

const grow = (i: number) => ({
  animation: `grow 900ms ${i * 60}ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
  transformOrigin: "bottom",
  transformBox: "fill-box" as const,
});

/** Roof height from which a plain block gets a warning light. */
const TALL = 150;

/** Red aircraft warning light, as on the top of real towers. */
function Beacon({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <g style={{ animation: `beacon 1.6s ${delay}s ease-in-out infinite` }}>
      <circle cx={x} cy={y} r="9" fill="#ef4444" opacity="0.3" />
      <circle cx={x} cy={y} r="3.5" fill="#ff4d4d" />
    </g>
  );
}

export function Skyline() {
  return (
    <svg aria-hidden viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" className="mx-auto aspect-[1200/260] min-h-44 w-full max-w-7xl">
      <g fill="currentColor">
        {TOWERS.map(([x, w, h], i) => (
          <g key={x} style={grow(i)}>
            <rect x={x} y={260 - h} width={w} height={h} rx="3" opacity={i % 2 ? 0.22 : 0.14} />
            {Array.from({ length: Math.floor(h / 28) }, (_, row) => (
              <rect
                key={row}
                x={x + 10 + ((row + i) % 3) * 12}
                y={260 - h + 12 + row * 26}
                width="6"
                height="8"
                fill="#a7f3d0"
                opacity="0.7"
                style={{ animation: `twinkle ${3 + ((row + i) % 4)}s ${row * 0.4}s ease-in-out infinite` }}
              />
            ))}
            {h >= TALL && <Beacon x={x + w / 2} y={260 - h - 3} delay={(i % 3) * 0.4} />}
          </g>
        ))}
        {/* Tower with an open crown */}
        <g style={grow(5)}>
          <path
            opacity="0.32"
            d="M428 260 L440 70 Q446 20 456 14 L462 14 Q452 70 472 92 Q492 70 482 14 L488 14 Q498 20 504 70 L516 260 Z"
          />
          <Beacon x={459} y={13} />
          <Beacon x={485} y={13} />
        </g>
        {/* Needle tower with an observation deck */}
        <g style={grow(9)}>
          <g opacity="0.32">
            <path d="M934 260 L952 60 L960 60 L978 260 Z" />
            <ellipse cx="956" cy="66" rx="24" ry="15" />
            <rect x="954" y="10" width="4" height="44" />
          </g>
          <Beacon x={956} y={10} delay={0.8} />
        </g>
      </g>
    </svg>
  );
}
