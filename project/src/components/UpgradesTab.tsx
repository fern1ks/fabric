import { useState } from "react";
import { BUILDINGS, UPGRADE_MAP, upgradeDesc } from "../game/data";
import type { UpgradeDef } from "../game/data";
import { fmt, fmtPct } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import { Title } from "./ui";

export default function UpgradesTab() {
  const g = useGame();
  const s = g.state;
  const d = g.d;
  const avail = g.availableUpgrades();
  const locked = g.lockedUpgrades();
  const [showBought, setShowBought] = useState(false);
  const bought = s.upgrades.map((id) => UPGRADE_MAP.get(id)).filter((u): u is UpgradeDef => !!u);
  const affordable = avail.filter((u) => u.cost <= s.gears).length;

  return (
    <div className="space-y-3">
      <Title
        eyebrow={`03 / ${L("исследования", "research")}`}
        title={`🔬 ${L("УЛУЧШЕНИЯ", "UPGRADES")}`}
        right={
          <button className="btn btn-primary" disabled={affordable === 0} onClick={() => game.buyAllUpgrades()}>
            {L("Купить всё доступное", "Buy all affordable")} {affordable > 0 && `(${affordable})`}
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Sum icon="📈" label={L("Множитель дохода", "Income multiplier")} value={`×${(d.additive * d.permProd).toFixed(2)}`} />
        <Sum icon="🎯" label={L("Крит", "Crit")} value={`${fmtPct(d.critChance)} ×${d.critMult}`} />
        <Sum icon="🖱️" label={L("Авто-клик", "Auto-click")} value={`${d.autoRate}/${L("с", "s")}`} />
        <Sum icon="✨" label={L("Золотая шестерня", "Golden gear")} value={`~${Math.round(105 * d.goldenInterval)}${L("с", "s")}`} />
      </div>

      {avail.length === 0 && (
        <div className="card p-5 text-center text-sm text-mute">
          {L("Пока нет доступных улучшений. Покупай здания и зарабатывай шестерёнки — новые откроются сами.", "No upgrades available yet. Buy buildings and earn gears — new ones will unlock on their own.")}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {avail.map((u) => {
          const can = s.gears >= u.cost;
          return (
            <button key={u.id} onClick={() => game.buyUpgrade(u.id)} className={`card flex items-center gap-3 p-2.5 text-left transition hover:bg-white/[.07] ${can ? "afford" : ""}`}>
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl">{u.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">{pick([u.ru, u.en])}</p>
                <p className="text-[11px] leading-snug text-mute">{upgradeDesc(u)}</p>
              </div>
              <div className={`num shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-extrabold ${can ? "bg-gradient-to-b from-accent2 to-accent text-black/85" : "bg-black/35 text-mute"}`}>
                {fmt(u.cost, 0)} ⚙️
              </div>
            </button>
          );
        })}
      </div>

      {locked.length > 0 && (
        <div>
          <p className="eyebrow !text-mute mb-2">🔒 {L("Скоро откроются", "Coming soon")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {locked.map((u) => (
              <div key={u.id} className="card flex items-center gap-3 p-2.5 opacity-55">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl grayscale">{u.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-tight">{pick([u.ru, u.en])}</p>
                  <p className="text-[11px] text-mute">
                    {u.kind === "bld"
                      ? `${L("Нужно", "Need")}: ${pick([BUILDINGS[u.b!].ru, BUILDINGS[u.b!].en])} ${s.owned[u.b!]}/${u.need}`
                      : `${L("Заработай за забег", "Earn this run")}: ${fmt(s.runEarned)} / ${fmt(u.need)}`}
                  </p>
                </div>
                <div className="num shrink-0 text-xs font-bold text-mute">{fmt(u.cost, 0)} ⚙️</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {bought.length > 0 && (
        <div>
          <button className="btn !text-xs" onClick={() => setShowBought((v) => !v)}>
            {showBought ? "▾" : "▸"} {L("Изучено", "Researched")}: {bought.length}
          </button>
          {showBought && (
            <div className="fade-in mt-2 flex flex-wrap gap-1.5">
              {bought.map((u) => (
                <span key={u.id} className="chip" title={`${pick([u.ru, u.en])} — ${upgradeDesc(u)}`}>
                  {u.icon} <span className="max-w-[130px] truncate">{pick([u.ru, u.en])}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Sum({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="card px-3 py-2">
      <p className="truncate text-[10px] uppercase tracking-wider text-mute">{icon} {label}</p>
      <p className="num text-base font-extrabold">{value}</p>
    </div>
  );
}
