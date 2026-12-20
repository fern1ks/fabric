import type { CSSProperties } from "react";

interface B {
  x: number; w: number; h: number; ch?: boolean; rank: number;
}
const SKY: B[] = [
  { x: 6, w: 44, h: 40, ch: true, rank: 1 },
  { x: 54, w: 34, h: 28, rank: 4 },
  { x: 92, w: 52, h: 56, ch: true, rank: 0 },
  { x: 148, w: 30, h: 34, rank: 5 },
  { x: 182, w: 46, h: 48, ch: true, rank: 2 },
  { x: 232, w: 34, h: 26, rank: 7 },
  { x: 270, w: 50, h: 60, ch: true, rank: 3 },
  { x: 324, w: 30, h: 32, rank: 6 },
  { x: 358, w: 36, h: 44, ch: true, rank: 8 },
];

const ITEMS = ["📦", "⚙️", "🔩", "📦", "🧰", "⚙️", "📦", "🔧"];

export default function FactoryScene({ stage, cps }: { stage: number; cps: number }) {
  const count = Math.min(SKY.length, 2 + Math.round(stage * 1.2));
  const speed = Math.max(0.35, 2.2 - Math.log10(cps + 1) * 0.16);
  const dur = Math.max(3.2, 10 - Math.log10(cps + 1) * 0.7);
  const nItems = cps > 0 ? Math.min(8, 3 + Math.floor(Math.log10(cps + 1))) : 0;
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-gradient-to-b from-black/30 to-black/10">
      <div className="relative w-full" style={{ aspectRatio: "4 / 1.05" }}>
        <svg viewBox="0 0 400 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax meet">
          <defs>
            <linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a3446" />
              <stop offset="1" stopColor="#141a25" />
            </linearGradient>
          </defs>
          {SKY.filter((b) => b.rank < count).map((b, bi) => {
            const top = 100 - b.h;
            const cols = Math.floor(b.w / 9);
            const rows = Math.floor((b.h - 6) / 9);
            return (
              <g key={bi}>
                {b.ch && (
                  <g>
                    <rect x={b.x + b.w - 14} y={top - 22} width="9" height="24" fill="#1d2431" />
                    <rect x={b.x + b.w - 15} y={top - 24} width="11" height="4" fill="var(--accent)" />
                    {[0, 1].map((k) => (
                      <circle key={k} className="puff" cx={b.x + b.w - 9.5} cy={top - 28} r="4.5" fill="#cfd8e8" style={{ animationDelay: `${(bi * 0.7 + k * 1.5) % 3.2}s`, ["--dx" as string]: "10px" } as CSSProperties} />
                    ))}
                  </g>
                )}
                <rect x={b.x} y={top} width={b.w} height={b.h} fill="url(#skyg)" stroke="rgba(255,255,255,.07)" />
                {Array.from({ length: rows }).map((_, r) =>
                  Array.from({ length: cols }).map((__, c) => {
                    const lit = (bi * 7 + r * 3 + c * 5) % 4 !== 0;
                    return <rect key={`${r}-${c}`} x={b.x + 5 + c * 9} y={top + 6 + r * 9} width="4.5" height="4.5" rx=".6" style={{ fill: lit ? "rgb(var(--glow))" : "#0b0f16" }} opacity={lit ? 0.5 + ((r + c) % 3) * 0.15 : 1} />;
                  }),
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="relative h-4">
        <div className="belt absolute inset-x-0 bottom-0 h-3 border-t border-white/10" style={{ ["--belt" as string]: `${speed}s` } as CSSProperties} />
        <div className="absolute inset-x-0 bottom-3">
          {Array.from({ length: nItems }).map((_, i) => (
            <span key={i} className="belt-item" style={{ ["--dur" as string]: `${dur}s`, ["--del" as string]: `${-(dur / nItems) * i}s` } as CSSProperties}>
              {ITEMS[i % ITEMS.length]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
