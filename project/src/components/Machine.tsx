import { useId } from "react";
import type { CSSProperties } from "react";
import type { Palette } from "../game/data";

export function gearPath(cx: number, cy: number, ro: number, ri: number, teeth: number): string {
  const step = (Math.PI * 2) / teeth;
  const prof: [number, boolean][] = [
    [0.04, false],
    [0.17, true],
    [0.47, true],
    [0.6, false],
    [0.82, false],
  ];
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    for (const [f, outer] of prof) {
      const a = (i + f) * step - Math.PI / 2;
      const r = outer ? ro : ri;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
  }
  return `M${pts.join("L")}Z`;
}

interface Props {
  stage: number;
  pal: Palette;
  dur?: number;
  hot?: boolean;
  className?: string;
}

const origin = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px` });

export default function Machine({ stage, pal, dur = 12, hot = false, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const teeth = 10 + stage * 2;
  const vars = { "--dur": `${dur}s` } as CSSProperties;
  const slow = { "--dur": `${dur * 2.4}s` } as CSSProperties;
  const rev = { "--dur": `${dur * 0.8}s` } as CSSProperties;

  return (
    <svg viewBox="0 0 300 300" className={className} role="img" aria-label="machine">
      <defs>
        <linearGradient id={`b${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={pal.c} />
          <stop offset=".45" stopColor={pal.a} />
          <stop offset="1" stopColor={pal.b} />
        </linearGradient>
        <linearGradient id={`d${uid}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={pal.c} />
          <stop offset=".5" stopColor={pal.a} />
          <stop offset="1" stopColor={pal.b} />
        </linearGradient>
        <radialGradient id={`i${uid}`} cx=".5" cy=".4" r=".7">
          <stop offset="0" stopColor="#1b2230" />
          <stop offset="1" stopColor="#07090e" />
        </radialGradient>
        <radialGradient id={`c${uid}`} cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".35" stopColor={pal.glow} />
          <stop offset="1" stopColor={pal.b} />
        </radialGradient>
        <radialGradient id={`g${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset=".55" stopColor={pal.glow} stopOpacity=".45" />
          <stop offset="1" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* аура */}
      <circle cx="150" cy="150" r={stage >= 6 ? 176 : 156} fill={`url(#g${uid})`} className={hot ? "od-glow" : "core-pulse"} />

      {/* спутники-шестерёнки */}
      {stage >= 5 && (
        <g className="rot" style={{ ...slow, ...origin(150, 150) }}>
          <circle cx="150" cy="150" r="146" fill="none" stroke={pal.glow} strokeOpacity=".35" strokeDasharray="3 7" strokeWidth="1.5" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a} 150 150)`}>
              <path d={gearPath(150, 4, 13, 9, 7)} fill={`url(#d${uid})`} stroke={pal.c} strokeOpacity=".6" strokeWidth="1" />
            </g>
          ))}
        </g>
      )}

      {/* ореол */}
      {stage >= 4 && (
        <g className="rot-rev" style={{ ...slow, ...origin(150, 150) }}>
          <circle cx="150" cy="150" r="136" fill="none" stroke={pal.c} strokeOpacity=".55" strokeWidth="2" strokeDasharray="14 10" />
        </g>
      )}

      {/* трубы с дымом */}
      {stage >= 2 && (
        <g>
          {[48, 226].map((x) => (
            <g key={x}>
              <rect x={x} y="22" width="26" height="62" rx="3" fill={`url(#b${uid})`} stroke={pal.c} strokeOpacity=".5" />
              <rect x={x - 3} y="18" width="32" height="9" rx="2" fill={pal.b} stroke={pal.c} strokeOpacity=".5" />
              <rect x={x} y="40" width="26" height="6" fill={pal.glow} opacity=".75" />
              {[0, 1, 2].map((k) => (
                <circle key={k} className="puff" cx={x + 13} cy="14" r="7" fill="#c9d3e3" style={{ animationDelay: `${k * 1.05}s`, ["--dx" as string]: k % 2 ? "12px" : "-8px" }} />
              ))}
            </g>
          ))}
        </g>
      )}

      {/* малые шестерни по углам */}
      {stage >= 1 && (
        <g>
          <g className="rot-rev" style={{ ...rev, ...origin(44, 252) }}>
            <path d={gearPath(44, 252, 32, 25, 9)} fill={`url(#d${uid})`} stroke={pal.c} strokeOpacity=".55" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="44" cy="252" r="9" fill={`url(#i${uid})`} />
          </g>
          <g className="rot-rev" style={{ ...rev, ...origin(256, 252) }}>
            <path d={gearPath(256, 252, 32, 25, 9)} fill={`url(#d${uid})`} stroke={pal.c} strokeOpacity=".55" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="256" cy="252" r="9" fill={`url(#i${uid})`} />
          </g>
        </g>
      )}
      {stage >= 3 && (
        <g>
          <line x1="150" y1="28" x2="150" y2="-10" stroke={pal.c} strokeWidth="3" strokeLinecap="round" />
          <circle className="blink" cx="150" cy="-12" r="5" fill="#ff4b4b" />
          <circle cx="150" cy="-12" r="9" fill="#ff4b4b" opacity=".25" />
        </g>
      )}

      {/* основание */}
      <ellipse cx="150" cy="286" rx="104" ry="9" fill="#000" opacity=".4" />

      {/* главная шестерня */}
      <g className="rot" style={{ ...vars, ...origin(150, 150) }}>
        <path d={gearPath(150, 150, 124, 102, teeth)} fill={`url(#b${uid})`} stroke={pal.c} strokeOpacity=".7" strokeWidth="2" strokeLinejoin="round" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <circle key={i} cx={150 + 92 * Math.cos(a)} cy={150 + 92 * Math.sin(a)} r="4.5" fill={pal.b} stroke={pal.c} strokeOpacity=".8" strokeWidth="1.3" />;
        })}
        <circle cx="150" cy="150" r="82" fill={`url(#i${uid})`} stroke={pal.a} strokeWidth="3" />
        {Array.from({ length: 6 }).map((_, i) => {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          return <line key={i} x1={150 + 46 * Math.cos(a)} y1={150 + 46 * Math.sin(a)} x2={150 + 80 * Math.cos(a)} y2={150 + 80 * Math.sin(a)} stroke={pal.a} strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />;
        })}
      </g>

      {/* встречная шестерня */}
      <g className="rot-rev" style={{ ...rev, ...origin(150, 150) }}>
        <path d={gearPath(150, 150, 66, 52, 9)} fill={`url(#d${uid})`} stroke={pal.c} strokeOpacity=".7" strokeWidth="1.5" strokeLinejoin="round" />
      </g>

      {/* ядро */}
      <circle cx="150" cy="150" r="38" fill={`url(#c${uid})`} stroke={pal.c} strokeWidth="2.5" className={hot ? "heat-hot" : "core-pulse"} />
      <circle cx="150" cy="150" r="46" fill="none" stroke={pal.glow} strokeOpacity=".5" strokeWidth="1.5" />
      <path d="M158 124 L135 155 L150 155 L141 181 L166 145 L151 145 Z" fill="#fff" opacity=".95" stroke={pal.b} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
