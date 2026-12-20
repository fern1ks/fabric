import { BUILDINGS, CLICK_PER_APPRENTICE, MILESTONES, RARITIES } from "../game/data";
import { fmt } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import type { BuyMode } from "../game/types";
import { Title } from "./ui";

const MODES: { id: BuyMode; label: string }[] = [
  { id: "1", label: "×1" },
  { id: "10", label: "×10" },
  { id: "100", label: "×100" },
  { id: "max", label: "MAX" },
];

export default function BuildingsTab() {
  const g = useGame();
  const s = g.state;
  const typesOwned = s.owned.filter((n) => n > 0).length;
  const known = BUILDINGS.map((b) => s.owned[b.id] > 0 || s.totalEarned >= b.cost * 0.1);
  const firstUnknown = known.indexOf(false);
  const hidden = firstUnknown === -1 ? 0 : BUILDINGS.length - firstUnknown - 1;

  return (
    <div className="space-y-3">
      <Title
        eyebrow={`02 / ${L("набор оборудования", "equipment")}`}
        title={
          <>
            {L("ЦЕХ", "FACTORY FLOOR")} <span className="chip align-middle !text-xs">{typesOwned}/{BUILDINGS.length}</span>
          </>
        }
        right={
          <div className="flex gap-1 rounded-xl border border-line bg-black/30 p-1" role="group" aria-label="buy mode">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => game.setSetting("buyMode", m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${s.settings.buyMode === m.id ? "bg-gradient-to-b from-accent2 to-accent text-black/85 shadow" : "text-mute hover:bg-white/10"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        }
      />
      <div className="bar"><i style={{ width: `${(typesOwned / BUILDINGS.length) * 100}%` }} /></div>

      <div className="grid gap-2">
        {BUILDINGS.map((b, i) => {
          if (!known[i]) {
            if (i !== firstUnknown) return null;
            return (
              <div key={b.id} className="card flex items-center gap-3 p-2.5 opacity-70">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-black/40 text-3xl grayscale">🔒</div>
                <div>
                  <p className="font-bold">???</p>
                  <p className="text-xs text-mute">
                    {L("Откроется после", "Unlocks after earning")} {fmt(b.cost * 0.1)} ⚙️ {L("за всё время", "in total")}
                  </p>
                </div>
              </div>
            );
          }
          return <Row key={b.id} i={i} />;
        })}
      </div>
      {hidden > 0 && (
        <p className="py-2 text-center text-xs text-mute">
          🔒 {L(`Ещё ${hidden} зданий откроются позже`, `${hidden} more buildings will unlock later`)}
        </p>
      )}
    </div>
  );
}

function Row({ i }: { i: number }) {
  const g = game;
  const b = BUILDINGS[i];
  const s = g.state;
  const d = g.d;
  const p = g.plan(i);
  const owned = s.owned[i];
  const col = RARITIES[b.tier].color;
  const unit = b.cps * d.bm[i] * d.additive * d.permProd * d.buffProd;
  const share = d.cps > 0 ? (d.per[i] / d.cps) * 100 : 0;
  const nextM = MILESTONES.find((m) => m > owned);
  return (
    <button
      onClick={() => g.buy(i)}
      className={`card group flex w-full items-center gap-3 p-2.5 text-left transition hover:bg-white/[.07] ${p.can ? "afford" : ""}`}
    >
      <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-xl text-3xl transition group-hover:scale-105" style={{ background: `${col}20`, border: `1px solid ${col}66` }}>
        <span className={owned === 0 && !p.can ? "opacity-60 grayscale" : ""}>{b.icon}</span>
        <span className="num absolute -bottom-1.5 -right-1.5 rounded-md border border-white/10 bg-black/85 px-1.5 text-[11px] font-extrabold">{fmt(owned, 0)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2">
          <span className="font-bold leading-tight">{pick([b.ru, b.en])}</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: col }}>
            {pick([RARITIES[b.tier].ru, RARITIES[b.tier].en])}
          </span>
        </div>
        <p className="line-clamp-1 text-xs text-mute">{pick([b.dRu, b.dEn])}</p>
        <p className="num mt-0.5 text-[11px] text-mute">
          <b className="text-good">+{fmt(unit, 1)}</b>/{L("с", "s")} {L("каждый", "each")}
          {i === 0 && <span className="text-accent2"> · +{fmt(CLICK_PER_APPRENTICE * d.bm[0] * d.additive * d.permProd, 2)} {L("к клику", "per click")}</span>}
          {owned > 0 && <span> · {share < 1 && share > 0 ? "<1" : share.toFixed(0)}%</span>}
          {nextM && owned > 0 && <span className="hidden sm:inline"> · {L("×2 на", "×2 at")} {nextM}</span>}
        </p>
      </div>
      <div className={`shrink-0 rounded-xl px-3 py-2 text-right transition ${p.can ? "bg-gradient-to-b from-accent2 to-accent text-black/85 shadow-[0_6px_16px_-6px_rgba(var(--glow),.8)]" : "bg-black/35 text-mute"}`}>
        <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">{p.qty > 0 ? `×${p.qty}` : "MAX"}</div>
        <div className="num whitespace-nowrap text-sm font-extrabold">{p.qty > 0 ? fmt(p.cost, 0) : "—"} ⚙️</div>
      </div>
    </button>
  );
}
