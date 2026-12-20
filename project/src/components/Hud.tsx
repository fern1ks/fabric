import type { CSSProperties } from "react";
import { audio } from "../game/audio";
import { BUFFS, buffDesc } from "../game/data";
import { fmt, fmtClock, fmtRate } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import type { BuffKey } from "../game/types";
import { gearPath } from "./Machine";

/* ───────── верхняя панель ───────── */
export function TopBar({ onSettings }: { onSettings: () => void }) {
  const g = useGame();
  const s = g.state;
  const lv = g.levelInfo();
  const saved = Date.now() - g.lastSaveAt < 1800;
  const set = g.setSetting.bind(g);
  return (
    <header className="px-3 pt-3 lg:px-4">
      <div className="panel flex items-center gap-2 px-3 py-2 sm:gap-3">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 100 100" className="h-10 w-10 shrink-0 drop-shadow-[0_0_10px_rgba(var(--glow),.6)]">
            <defs>
              <linearGradient id="logoG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--accent2)" />
                <stop offset="1" stopColor="var(--accent)" />
              </linearGradient>
            </defs>
            <g className="rot" style={{ ["--dur" as string]: "9s", transformOrigin: "50px 50px" } as CSSProperties}>
              <path d={gearPath(50, 50, 46, 36, 10)} fill="url(#logoG)" />
              <circle cx="50" cy="50" r="17" fill="#10141d" />
            </g>
            <path d="M54 36 L42 52 L50 52 L46 66 L59 48 L51 48 Z" fill="#fff" />
          </svg>
          <div className="leading-none">
            <div className="h-display grad-text text-2xl font-bold">{L("ФАБРИКА", "FACTORY")}</div>
            <div className="mt-1 hidden text-[10px] font-bold tracking-[.28em] text-mute sm:block">{L("ИНДУСТРИАЛЬНАЯ ИМПЕРИЯ", "INDUSTRIAL EMPIRE")}</div>
          </div>
        </div>

        <div className="mx-auto hidden min-w-0 max-w-[340px] flex-1 items-center gap-3 md:flex">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-accent2 to-accent font-display text-lg font-bold text-black/80">{lv.level}</div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-bold">{s.name}</span>
              <span className="num shrink-0 text-mute">{Math.floor(lv.into)} / {lv.need} XP</span>
            </div>
            <div className="bar mt-1"><i style={{ width: `${lv.pct * 100}%` }} /></div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <div className="mr-1 hidden items-center gap-1.5 text-[10px] font-bold tracking-widest text-mute xl:flex">
            <i className={`inline-block h-2 w-2 rounded-full ${g.saveError ? "bg-bad" : saved ? "bg-good" : "bg-mute/50"}`} />
            {g.saveError ? L("ОШИБКА SAVE", "SAVE ERROR") : saved ? L("СОХРАНЕНО", "SAVED") : L("АВТОСЕЙВ", "AUTOSAVE")}
          </div>
          <button className="btn !px-2.5 !py-2" title={L("Музыка", "Music")} onClick={() => { audio.unlock(); set("music", !s.settings.music); }}>
            <span className={s.settings.music ? "text-accent" : "opacity-60"}>♪</span>
          </button>
          <button className="btn !px-2.5 !py-2" title={L("Звуки", "Sounds")} onClick={() => { audio.unlock(); set("sfx", s.settings.sfx > 0 ? 0 : 0.5); }}>
            {s.settings.sfx > 0 ? "🔊" : "🔇"}
          </button>
          <button className="btn !px-2.5 !py-2 text-xs" title="Language" onClick={() => set("lang", s.settings.lang === "ru" ? "en" : "ru")}>
            {s.settings.lang.toUpperCase()}
          </button>
          <button className="btn !px-2.5 !py-2" title={L("Настройки", "Settings")} onClick={onSettings}>⚙️</button>
        </div>
      </div>
      {/* компактный уровень для мобильных */}
      <div className="mt-2 flex items-center gap-2 px-1 md:hidden">
        <span className="chip !bg-accent/20 text-accent">{L("Ур.", "Lv.")} {lv.level}</span>
        <div className="bar flex-1"><i style={{ width: `${lv.pct * 100}%` }} /></div>
        <span className="num text-[10px] text-mute">{Math.floor(lv.into)}/{lv.need}</span>
      </div>
    </header>
  );
}

/* ───────── ресурсы ───────── */
export function ResourceStrip() {
  const g = useGame();
  const s = g.state;
  const d = g.d;
  return (
    <div className="grid grid-cols-2 gap-2 px-3 pt-3 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:px-4">
      <div className="panel col-span-2 flex items-center gap-3 px-4 py-2.5 lg:col-span-1">
        <div className="rot grid h-11 w-11 shrink-0 place-items-center text-4xl drop-shadow-[0_0_12px_rgba(var(--glow),.7)]" style={{ ["--dur" as string]: "14s" } as CSSProperties}>⚙️</div>
        <div className="min-w-0">
          <p className="eyebrow !text-mute">{L("Шестерёнки", "Gears")}</p>
          <p className="h-display num truncate text-3xl font-bold leading-tight sm:text-4xl">{fmt(s.gears, 0)}</p>
          <p className="text-[11px] text-mute">{L("Основная валюта", "Main currency")}</p>
        </div>
      </div>
      <Stat label={L("За клик", "Per click")} value={`+${fmt(d.clickPower, 1)}`} hint={L("Сила клика", "Click power")} />
      <Stat label={L("В секунду", "Per second")} value={fmtRate(d.cps)} hint={L("Пассивный доход", "Passive income")} glow={d.buffProd > 1} />
      <div className="panel col-span-2 flex items-center justify-around gap-2 px-3 py-2 lg:col-span-1">
        <Res icon="🔩" value={fmt(s.bolts, 0)} label={L("Болты", "Bolts")} cls="text-yellow-300" />
        <Res icon="📦" value={fmt(s.crates, 0)} label={L("Контейнеры", "Crates")} cls="text-sky-300" />
        <Res icon="📜" value={fmt(s.patents, 0)} label={L("Патенты", "Patents")} cls="text-violet-300" />
      </div>
    </div>
  );
}

function Stat({ label, value, hint, glow }: { label: string; value: string; hint: string; glow?: boolean }) {
  return (
    <div className={`panel px-4 py-2.5 ${glow ? "pulse-ring" : ""}`}>
      <p className="eyebrow !text-mute">{label}</p>
      <p className={`h-display num truncate text-2xl font-bold leading-tight sm:text-3xl ${glow ? "text-accent2" : ""}`}>{value}</p>
      <p className="text-[11px] text-mute">{hint}</p>
    </div>
  );
}

function Res({ icon, value, label, cls }: { icon: string; value: string; label: string; cls: string }) {
  return (
    <div className="min-w-0 text-center" title={label}>
      <div className="text-xl leading-none">{icon}</div>
      <div className={`num mt-1 text-lg font-bold leading-none ${cls}`}>{value}</div>
      <div className="mt-1 truncate text-[10px] uppercase tracking-wider text-mute">{label}</div>
    </div>
  );
}

/* ───────── активные бафы ───────── */
export function BuffBar() {
  const g = useGame();
  const now = Date.now();
  const active = (Object.keys(BUFFS) as BuffKey[]).filter((k) => (g.state.buffs[k] ?? 0) > now && k !== "overdrive");
  if (!active.length) return null;
  return (
    <div className="flex flex-wrap gap-2 px-3 pt-2 lg:px-4">
      {active.map((k) => {
        const b = BUFFS[k];
        const left = ((g.state.buffs[k] ?? 0) - now) / 1000;
        return (
          <div key={k} className="pop-in chip !px-3 !py-1.5 !text-xs" style={{ borderColor: b.color, background: `${b.color}22` }}>
            <span className="text-base">{b.icon}</span>
            <b>{pick([b.ru, b.en])}</b>
            <span className="text-mute">{buffDesc(k)}</span>
            <span className="num font-bold" style={{ color: b.color }}>{fmtClock(left)}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ───────── золотая шестерня ───────── */
export function GoldenGearButton() {
  const g = useGame();
  const gg = g.golden;
  if (!gg) return null;
  const left = Math.max(0, gg.until - Date.now());
  const frac = left / gg.life;
  const C = 2 * Math.PI * 44;
  return (
    <button
      key={gg.id}
      className="golden-gear h-20 w-20 sm:h-24 sm:w-24"
      style={{ left: `${gg.x}%`, top: `${gg.y}%`, opacity: left < 3000 ? 0.55 + 0.45 * Math.abs(Math.sin(left / 120)) : 1 }}
      aria-label={L("Золотая шестерня", "Golden gear")}
      onPointerDown={(e) => {
        e.preventDefault();
        audio.unlock();
        game.clickGolden();
      }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="gold1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff6b8" />
            <stop offset=".5" stopColor="#ffc933" />
            <stop offset="1" stopColor="#d9830a" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="3" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#fff3a0" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 50 50)" />
        <g className="rot" style={{ ["--dur" as string]: "6s", transformOrigin: "50px 50px" } as CSSProperties}>
          <path d={gearPath(50, 50, 36, 28, 10)} fill="url(#gold1)" stroke="#fff6c2" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        <circle cx="50" cy="50" r="14" fill="#8a4f00" stroke="#ffe27a" strokeWidth="2" />
        <text x="50" y="57" textAnchor="middle" fontSize="20" fill="#fff0a0">★</text>
      </svg>
    </button>
  );
}

/* ───────── уведомления ───────── */
export function Toasts() {
  const g = useGame();
  return (
    <div className="pointer-events-none fixed right-2 top-2 z-[70] flex w-[min(94vw,380px)] flex-col gap-2 sm:right-3 sm:top-3">
      {g.toasts.map((t) => (
        <div
          key={t.id}
          className={`slide-in flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold shadow-2xl backdrop-blur-md ${
            t.kind === "gold" ? "border-yellow-400/60 bg-[#2a2006]/90 text-yellow-100" : t.kind === "good" ? "border-good/50 bg-[#08210f]/90 text-green-100" : t.kind === "bad" ? "border-bad/50 bg-[#2a0b0b]/90" : "border-line bg-black/80"
          }`}
        >
          <span className="text-xl leading-none">{t.icon}</span>
          <span className="leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  );
}
