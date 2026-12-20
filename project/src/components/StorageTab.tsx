import { BOLT_ITEMS } from "../game/data";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import { Hint, Title } from "./ui";

const ODDS: [string, string, string][] = [
  ["⚙️", "Шестерёнки", "Gears"],
  ["🔩", "Золотые болты", "Golden bolts"],
  ["🏭", "Бесплатные здания", "Free buildings"],
  ["🚀", "Усилители", "Boosters"],
  ["🎓", "Опыт компании", "Company XP"],
  ["🎨", "Скины и темы", "Skins & themes"],
  ["💎", "Джекпот", "Jackpot"],
];

export default function StorageTab() {
  const g = useGame();
  const s = g.state;
  return (
    <div className="space-y-5">
      <section>
        <Title eyebrow={`08 / ${L("логистика", "logistics")}`} title={`📦 ${L("СКЛАД", "STORAGE")}`} />
        <div className="panel flex flex-col items-center gap-4 p-4 sm:flex-row">
          <div className="relative shrink-0">
            <div className={`text-[88px] leading-none drop-shadow-[0_10px_20px_rgba(0,0,0,.5)] ${s.crates > 0 ? "crate-shake" : "opacity-40 grayscale"}`} key={s.crates > 0 ? "y" : "n"}>📦</div>
            <span className="num absolute -right-2 -top-1 grid h-9 min-w-9 place-items-center rounded-full border-2 border-white/20 bg-gradient-to-b from-accent2 to-accent px-2 text-lg font-extrabold text-black/85">{s.crates}</span>
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="font-bold">{L("Контейнеры со случайной наградой", "Crates with a random reward")}</p>
            <p className="mt-1 text-xs text-mute">
              {L("Падают с золотых шестерён, уровней компании, заданий и достижений.", "Dropped by golden gears, company levels, tasks and achievements.")}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {ODDS.map((o) => (
                <span key={o[0]} className="chip">{o[0]} {pick([o[1], o[2]])}</span>
              ))}
            </div>
            <button className="btn btn-gold mt-3" disabled={s.crates < 1} onClick={() => game.openCrate()}>
              📦 {L("Открыть контейнер", "Open a crate")}
            </button>
          </div>
        </div>
      </section>

      <section>
        <Title eyebrow={`09 / ${L("магазин болтов", "bolt shop")}`} title={`🔩 ${L("ЗОЛОТЫЕ БОЛТЫ", "GOLDEN BOLTS")}: ${s.bolts}`} />
        <div className="grid gap-2 sm:grid-cols-2">
          {BOLT_ITEMS.map((it) => {
            const can = s.bolts >= it.cost;
            return (
              <button key={it.id} onClick={() => game.buyBolt(it.id)} className={`card flex items-center gap-3 p-3 text-left transition hover:bg-white/[.07] ${can ? "afford" : ""}`}>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl">{it.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-tight">{pick([it.ru, it.en])}</p>
                  <p className="text-[11px] leading-snug text-mute">{pick([it.dRu, it.dEn])}</p>
                </div>
                <div className={`num shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-extrabold ${can ? "bg-gradient-to-b from-[#fff1a8] to-[#f0a020] text-black/85" : "bg-black/35 text-mute"}`}>{it.cost} 🔩</div>
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <Hint>💡 {L("Золотые болты — редкая валюта. Лови золотые шестерни, выполняй задания и повышай уровень компании.", "Golden bolts are a rare currency. Catch golden gears, complete tasks and level up your company.")}</Hint>
        </div>
      </section>
    </div>
  );
}
