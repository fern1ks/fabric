import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { audio } from "../game/audio";
import { BUFFS, BUILDINGS, SKINS, SKIN_MAP, STAGES } from "../game/data";
import { fmt } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import FactoryScene from "./FactoryScene";
import Machine from "./Machine";
import ParticleCanvas from "./ParticleCanvas";
import type { ParticlesApi } from "./ParticleCanvas";

interface Floater {
  id: number;
  x: number;
  y: number;
  text: string;
  crit: boolean;
  dx: number;
}

const TIPS: [string, string][] = [
  ["Подмастерье усиливает каждый твой клик. Остальные здания работают сами — даже когда ты не нажимаешь!", "Apprentices boost every click. Other buildings work on their own, even while you're away!"],
  ["Быстро кликай (5+ раз в секунду), чтобы разогнать машину: на 100% включится ОВЕРДРАЙВ с кликом ×3.", "Click fast (5+ times a second) to heat up the machine: at 100% OVERDRIVE kicks in with click ×3."],
  ["Лови золотую шестерню — она даёт ускорение, клик-шторм, болты или контейнер.", "Catch the golden gear — it grants a frenzy, click storm, bolts or a crate."],
  ["Реорганизация сбрасывает цех, но навсегда даёт патенты: +5% к доходу за каждый.", "Reorganization resets the plant but permanently grants patents: +5% income each."],
  ["Заходи каждый день: серия ежедневных наград до 7 дней даёт контейнеры и болты.", "Come back daily: a 7-day reward streak gives crates and bolts."],
  ["Нажми пробел или Enter — это быстрый клик с клавиатуры.", "Press Space or Enter for a quick keyboard click."],
  ["Улучшения зданий ×2 открываются на 1, 10, 25, 50 и дальше штуках — копи и покупай!", "Building upgrades (×2) unlock at 1, 10, 25, 50 owned and beyond — save up and buy!"],
];

export default function ClickerPanel() {
  const g = useGame();
  const s = g.state;
  const d = g.d;
  const stage = g.stage();
  const skin = SKIN_MAP.get(s.skin) ?? SKINS[0];
  const stageRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const fx = useRef<ParticlesApi>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const idRef = useRef(0);

  const doClick = useCallback((cx?: number, cy?: number) => {
    audio.unlock();
    const r = game.click();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    const jitter = () => (Math.random() - 0.5) * 70;
    const x = cx !== undefined ? cx - box.left : box.width / 2 + jitter();
    const y = cy !== undefined ? cy - box.top : box.height / 2 + jitter();
    const id = ++idRef.current;
    const text = (r.crit ? "💥 " : "+") + fmt(r.gain, 1);
    setFloaters((f) => [...f.slice(-12), { id, x, y: y - 18, text, crit: r.crit, dx: (Math.random() - 0.5) * 60 }]);
    window.setTimeout(() => setFloaters((f) => f.filter((i) => i.id !== id)), 1000);
    if (game.state.settings.particles) {
      const pal = (SKIN_MAP.get(game.state.skin) ?? SKINS[0]).pal;
      fx.current?.burst(x, y, { n: r.crit ? 22 : r.od ? 11 : 7, colors: [pal.glow, pal.c, "#ffffff"], power: r.crit ? 1.4 : 1 });
    }
    btnRef.current?.animate(
      [{ transform: "scale(1)" }, { transform: `scale(${r.crit ? 0.9 : 0.95}) rotate(${(Math.random() - 0.5) * 3}deg)` }, { transform: "scale(1)" }],
      { duration: 130, easing: "ease-out" },
    );
  }, []);

  useEffect(() => {
    const h = () => doClick();
    window.addEventListener("factory-click", h);
    return () => window.removeEventListener("factory-click", h);
  }, [doClick]);

  const od = g.buffActive("overdrive");
  const odLeft = od ? Math.max(0, ((s.buffs.overdrive ?? 0) - Date.now()) / 1000) : 0;
  const spinDur = Math.max(2.2, 16 - Math.log10(d.cps + 1) * 1.7) * (od ? 0.45 : 1);
  const next = STAGES[stage + 1];
  const stagePct = next ? Math.min(1, Math.max(0, (Math.log10(Math.max(1, s.totalEarned)) - Math.log10(Math.max(1, STAGES[stage].at))) / (Math.log10(next.at) - Math.log10(Math.max(1, STAGES[stage].at)) || 1))) : 1;
  const owned = BUILDINGS.map((b, i) => ({ b, n: s.owned[i] })).filter((x) => x.n > 0);
  const tip = TIPS[Math.floor(s.playTime / 25) % TIPS.length];
  const totalOwned = s.owned.reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-3">
      <section className="panel p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <p className="eyebrow">01 / {L("производство", "production")}</p>
            <h2 className="h-display text-2xl font-bold leading-tight">
              {STAGES[stage].icon} <span className="grad-text">{pick([STAGES[stage].ru, STAGES[stage].en])}</span>
            </h2>
          </div>
          <span className="chip text-good">
            <i className="inline-block h-2 w-2 animate-pulse rounded-full bg-good" /> LIVE
          </span>
        </div>
        {next && (
          <div className="mb-3">
            <div className="mb-1 flex justify-between text-[11px] text-mute">
              <span>{L("До стадии", "Next stage")}: {next.icon} {pick([next.ru, next.en])}</span>
              <span className="num">{fmt(s.totalEarned)} / {fmt(next.at)}</span>
            </div>
            <div className="bar"><i style={{ width: `${stagePct * 100}%` }} /></div>
          </div>
        )}

        <FactoryScene stage={stage} cps={d.cps} />

        <div ref={stageRef} className="relative mx-auto mt-9 w-full max-w-[380px] select-none">
          {/* орбиты */}
          <div className="pointer-events-none absolute inset-[-3%] rounded-full border border-dashed border-accent/25 rot" style={{ ["--dur" as string]: "40s" } as CSSProperties} />
          <div className="pointer-events-none absolute inset-[4%] rounded-full border border-accent/10 rot-rev" style={{ ["--dur" as string]: "28s" } as CSSProperties} />
          <div className="relative mx-auto w-[86%]">
            <button
              ref={btnRef}
              type="button"
              className="machine-btn"
              aria-label={L("Нажми, чтобы произвести шестерёнки", "Click to produce gears")}
              onPointerDown={(e) => {
                e.preventDefault();
                doClick(e.clientX, e.clientY);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") e.preventDefault();
              }}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
            >
              <Machine stage={stage} pal={skin.pal} dur={spinDur} hot={od} />
            </button>
          </div>
          <ParticleCanvas apiRef={fx} />
          {floaters.map((f) => (
            <div key={f.id} className={`float-num ${f.crit ? "crit" : ""}`} style={{ left: f.x, top: f.y, ["--dx" as string]: `${f.dx}px` } as CSSProperties}>
              {f.text}
            </div>
          ))}
        </div>

        {/* разгон */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span className={od ? "text-[#ff7a45]" : "text-mute"}>
              {od ? `🌡️ ${L("ОВЕРДРАЙВ", "OVERDRIVE")} ×${BUFFS.overdrive.click} · ${odLeft.toFixed(1)}${L("с", "s")}` : `🌡️ ${L("РАЗГОН", "HEAT")} +${Math.round((g.heat / 100) * 50 * d.heatMult)}%`}
            </span>
            <span className="num text-mute">{Math.round(g.heat)}%</span>
          </div>
          <div className="bar h-3">
            <i
              className={od ? "heat-hot" : ""}
              style={{ width: `${g.heat}%`, background: od ? "linear-gradient(90deg,#ff3d2e,#ffb02e,#fff2a0)" : undefined }}
            />
          </div>
        </div>

        <div className="mt-3 text-center">
          <p className="h-display text-lg font-semibold tracking-wide">{L("ЖМИ НА МАШИНУ", "TAP THE MACHINE")}</p>
          <p className="text-xs text-mute">
            +{fmt(d.clickPower, 1)} ⚙️ {L("за клик", "per click")} · {Math.round(d.critChance * 100)}% {L("крит", "crit")} ×{d.critMult} · <kbd className="rounded bg-white/10 px-1">Space</kbd>
          </p>
        </div>
      </section>

      <section className="panel p-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <Mini label={L("Всего кликов", "Total clicks")} value={fmt(s.totalClicks, 0)} />
          <Mini label={L("Зданий", "Buildings")} value={fmt(totalOwned, 0)} />
          <Mini label={L("Заработано", "Earned")} value={fmt(s.totalEarned)} />
        </div>
        {owned.length > 0 && (
          <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {owned.map(({ b, n }, i) => (
              <span key={b.id} className="chip shrink-0" title={pick([b.ru, b.en])} style={{ animation: `fadeIn .3s ${Math.min(i, 8) * 0.03}s both` }}>
                <span className="text-sm">{b.icon}</span>
                <span className="num">{fmt(n, 0)}</span>
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 flex gap-2 rounded-xl border border-line bg-black/20 p-2.5 text-xs text-mute">
          <span>💡</span>
          <p key={Math.floor(s.playTime / 25)} className="fade-in leading-relaxed">
            <b className="text-ink">{L("Подсказка", "Tip")}:</b> {pick(tip)}
          </p>
        </div>
      </section>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-2 py-2">
      <p className="text-[10px] uppercase tracking-wider text-mute">{label}</p>
      <p className="num text-base font-bold">{value}</p>
    </div>
  );
}

