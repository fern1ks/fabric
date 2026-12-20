import { SKINS, THEMES } from "../game/data";
import { fmt } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import Machine from "./Machine";
import { Title } from "./ui";

export default function StyleTab() {
  const g = useGame();
  const s = g.state;
  return (
    <div className="space-y-5">
      <section>
        <Title eyebrow={`10 / ${L("кастомизация", "customization")}`} title={`🎨 ${L("СКИНЫ МАШИНЫ", "MACHINE SKINS")}`} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {SKINS.map((k) => {
            const own = s.skins.includes(k.id);
            const on = s.skin === k.id;
            const have = k.cur === "gears" ? s.gears : s.bolts;
            const can = own || have >= k.cost;
            return (
              <button key={k.id} onClick={() => game.buyOrEquip("skin", k.id)} className={`card flex flex-col items-center gap-1 p-2.5 text-center transition hover:bg-white/[.07] ${on ? "!border-accent shadow-[0_0_20px_-6px_rgba(var(--glow),.8)]" : ""}`}>
                <div className="w-24"><Machine stage={3} pal={k.pal} dur={18} /></div>
                <p className="text-sm font-bold">{pick([k.ru, k.en])}</p>
                <span className={`num rounded-lg px-2 py-1 text-[11px] font-extrabold ${on ? "bg-accent text-black/85" : own ? "bg-white/10" : can ? "bg-gradient-to-b from-accent2 to-accent text-black/85" : "bg-black/35 text-mute"}`}>
                  {on ? L("Надето", "Equipped") : own ? L("Надеть", "Equip") : `${fmt(k.cost, 0)} ${k.cur === "gears" ? "⚙️" : "🔩"}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <Title eyebrow={`11 / ${L("атмосфера", "atmosphere")}`} title={`🌆 ${L("ТЕМЫ ЦЕХА", "FACTORY THEMES")}`} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {THEMES.map((t) => {
            const own = s.themes.includes(t.id);
            const on = s.theme === t.id;
            const have = t.cur === "gears" ? s.gears : s.bolts;
            const can = own || have >= t.cost;
            return (
              <button key={t.id} onClick={() => game.buyOrEquip("theme", t.id)} className={`card flex flex-col gap-2 p-2.5 text-center transition hover:bg-white/[.07] ${on ? "!border-accent shadow-[0_0_20px_-6px_rgba(var(--glow),.8)]" : ""}`}>
                <div className="relative h-16 w-full overflow-hidden rounded-lg border border-white/10" style={{ background: `linear-gradient(135deg, #05060a, ${t.bg})` }}>
                  <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full blur-xl" style={{ background: t.accent, opacity: 0.55 }} />
                  <div className="absolute bottom-2 left-2 h-2 w-16 rounded-full" style={{ background: t.accent }} />
                  <div className="absolute bottom-5 left-2 h-2 w-10 rounded-full bg-white/20" />
                </div>
                <p className="text-sm font-bold">{pick([t.ru, t.en])}</p>
                <span className={`num rounded-lg px-2 py-1 text-[11px] font-extrabold ${on ? "bg-accent text-black/85" : own ? "bg-white/10" : can ? "bg-gradient-to-b from-accent2 to-accent text-black/85" : "bg-black/35 text-mute"}`}>
                  {on ? L("Применена", "Active") : own ? L("Применить", "Apply") : `${fmt(t.cost, 0)} ${t.cur === "gears" ? "⚙️" : "🔩"}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
