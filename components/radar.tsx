"use client";

export type Blip = { name: string; strength: number; selected: boolean; custom?: boolean };

const SIZE = 400;
const C = SIZE / 2;
const RINGS = [48, 96, 144, 188];
const MAX_BLIPS = 16;
// Rounded so server and client render identical SVG attributes (trig can differ in the last digits).
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * A radar scope. Each blip is a competitor: the more search results mention it, the closer it sits to the
 * company in the middle. Selected competitors glow. Purely visual (aria-hidden); the ranked list is the
 * accessible control, so clicking a blip only mirrors it. `flat` drops the drop shadow so the scope sits in a
 * tinted bay instead of floating above it.
 */
export function Radar({
  center,
  blips = [],
  scanning = false,
  showLabels = true,
  flat = false,
  onToggle,
  onHover,
  highlight,
  className = "",
}: {
  center?: string;
  blips?: Blip[];
  scanning?: boolean;
  showLabels?: boolean;
  flat?: boolean;
  onToggle?: (name: string) => void;
  /** Mirrors hover with the ranked list, so the two views point at the same competitor. */
  onHover?: (name: string | null) => void;
  highlight?: string | null;
  className?: string;
}) {
  const shown = blips.slice(0, MAX_BLIPS);
  const max = Math.max(1, ...shown.map((b) => b.strength));
  const step = 360 / Math.max(shown.length, 1);

  const placed = shown.map((b, i) => {
    // Spread evenly round the scope, starting top-right; stronger mentions sit closer to the middle.
    const angle = ((i * step + 34) * Math.PI) / 180;
    const r = b.custom || b.strength === 0 ? 176 : 62 + (1 - b.strength / max) * 112;
    const x = r2(C + r * Math.sin(angle));
    const y = r2(C - r * Math.cos(angle));
    // Labels point outward near the middle, inward near the rim, so they stay inside the scope.
    const outward = Math.abs(x - C) < 70;
    return { ...b, x, y, right: outward ? x >= C : x < C };
  });

  return (
    <div className={`relative aspect-square w-full select-none ${className}`} aria-hidden="true">
      {/* Scope face */}
      <div
        className={`absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,white_0%,oklch(0.975_0.006_250)_62%,oklch(0.93_0.014_252)_100%)] ${
          flat
            ? "shadow-[inset_0_0_0_1px_oklch(0.84_0.02_254),0_1px_2px_oklch(0.235_0.06_266/0.06)]"
            : "shadow-[inset_0_0_0_1px_oklch(0.84_0.02_254),0_30px_60px_-30px_oklch(0.235_0.06_266/0.35)]"
        }`}
      />

      {/* Sweep: the page's one piece of ambient motion, off when reduced motion is requested */}
      <div className="absolute inset-[2%] overflow-hidden rounded-full">
        <div
          className={`absolute inset-0 rounded-full motion-safe:animate-sweep ${scanning ? "[animation-duration:2.2s]" : ""}`}
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg 285deg, oklch(0.53 0.235 266 / 0.05) 300deg, oklch(0.53 0.235 266 / 0.28) 359deg, oklch(0.53 0.235 266 / 0.7) 360deg)",
          }}
        />
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full">
        {RINGS.map((r) => (
          <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="oklch(0.84 0.02 254)" strokeWidth={1} />
        ))}
        <line x1={C} y1={C - 196} x2={C} y2={C + 196} stroke="oklch(0.84 0.02 254)" strokeDasharray="2 5" />
        <line x1={C - 196} y1={C} x2={C + 196} y2={C} stroke="oklch(0.84 0.02 254)" strokeDasharray="2 5" />
        {Array.from({ length: 72 }, (_, i) => {
          const a = (i * 5 * Math.PI) / 180;
          const inner = i % 6 === 0 ? 182 : 186;
          return (
            <line
              key={i}
              x1={r2(C + inner * Math.sin(a))}
              y1={r2(C - inner * Math.cos(a))}
              x2={r2(C + 190 * Math.sin(a))}
              y2={r2(C - 190 * Math.cos(a))}
              stroke="oklch(0.69 0.03 256)"
              strokeWidth={i % 6 === 0 ? 1.2 : 0.6}
            />
          );
        })}

        {placed.map((b) => (
          <g
            key={b.name}
            className={onToggle ? "cursor-pointer" : undefined}
            onClick={onToggle ? () => onToggle(b.name) : undefined}
            onMouseEnter={onHover ? () => onHover(b.name) : undefined}
            onMouseLeave={onHover ? () => onHover(null) : undefined}
          >
            {highlight === b.name && (
              <circle cx={b.x} cy={b.y} r={11} fill="oklch(0.53 0.235 266 / 0.12)" stroke="oklch(0.53 0.235 266)" strokeWidth={1.5} />
            )}
            {b.selected && (
              <circle
                cx={b.x}
                cy={b.y}
                r={5}
                fill="var(--color-contact)"
                className="motion-safe:animate-ping-slow"
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />
            )}
            <circle
              cx={b.x}
              cy={b.y}
              r={b.selected ? 5.5 : 4.5}
              fill={b.selected ? "var(--color-contact)" : "white"}
              stroke={b.selected ? "white" : "oklch(0.55 0.038 258)"}
              strokeWidth={b.selected ? 2 : 1.5}
            />
            {showLabels && (
              <text
                x={b.x + (b.right ? 10 : -10)}
                y={b.y + 4}
                textAnchor={b.right ? "start" : "end"}
                className="font-sans"
                fontSize={12.5}
                fontWeight={b.selected || highlight === b.name ? 600 : 500}
                fill={b.selected || highlight === b.name ? "oklch(0.235 0.06 266)" : "oklch(0.55 0.038 258)"}
                paintOrder="stroke"
                stroke="oklch(0.975 0.006 250)"
                strokeWidth={4}
                strokeLinejoin="round"
              >
                {b.name}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* The company being tracked, in the middle */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        {center ? (
          <span className="block max-w-36 truncate rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white shadow-lg shadow-zinc-900/20">
            {center}
          </span>
        ) : (
          <span className="block size-3 rounded-full bg-zinc-900 ring-4 ring-white" />
        )}
      </div>
    </div>
  );
}

/** The small scope used as the Rival Radar wordmark glyph. */
export function RadarGlyph({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="oklch(0.235 0.06 266)" />
      <circle cx="16" cy="16" r="10" fill="none" stroke="white" strokeOpacity="0.25" />
      <circle cx="16" cy="16" r="5" fill="none" stroke="white" strokeOpacity="0.25" />
      <path d="M16 16 L16 1 A15 15 0 0 1 29 8.5 Z" fill="oklch(0.68 0.19 267)" fillOpacity="0.85" />
      <circle cx="22.5" cy="10.5" r="2.2" fill="var(--color-contact)" />
      <circle cx="16" cy="16" r="1.6" fill="white" />
    </svg>
  );
}
