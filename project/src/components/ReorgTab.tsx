import { PERKS, perkDesc } from "../game/data";
import { fmt } from "../game/format";
import { L, pick } from "../game/lang";
import { PATENT_BONUS, game, useGame } from "../game/store";
import { ui } from "../game/ui";
import { Title } from "./ui";

export default function ReorgTab() {
  const g = useGame();
  const s = g.state;
  const gain = g.patentGain();
  const nextAt = g.nextPatentAt();
  const prevAt = gain * gain * gain * 1e9;
  const pb = Math.round(PATENT_BONUS * 100);
  const pct = Math.min(1, Math.max(0, (s.runEarned - prevAt) / (nextAt - prevAt)));
  const perks = [...PERKS].sort((a, b) => a.cost - b.cost);

  const ask = () =>
    ui.ask({
      title: L("Реорганизовать компанию?", "Reorganize the company?"),
      text: L(
        `Шестерёнки, здания и улучшения будут сброшены. Ты получишь ${gain} патентов (+${gain * pb}% к доходу навсегда) и +5% за реорганизацию. Достижения, скины, болты, контейнеры и уровень сохранятся.`,
        `Gears, buildings and upgrades will be reset. You will receive ${gain} patents (+${gain * pb}% income forever) and +5% for the reorganization. Achievements, skins, bolts, crates and level are kept.`,
      ),
      ok: L("Реорганизовать", "Reorganize"),
      onOk: () => game.prestige(),
    });

  return (
    <div className="space-y-4">
      <Title eyebrow={`12 / ${L("престиж", "prestige")}`} title={`♻️ ${L("РЕОРГАНИЗАЦИЯ", "REORGANIZATION")}`} />
      <div className="panel overflow-hidden">
        <div className="hazard h-2" />
        <div className="space-y-3 p-4">
          <p className="text-sm leading-relaxed text-mute">
            {L(
              `Продай всё и начни заново с мощным бонусом: за выручку этого забега ты получаешь патенты. Каждый патент навсегда даёт +${pb}% к доходу, а ещё ими покупаются постоянные перки.`,
              `Sell everything and start over with a powerful bonus: this run's revenue turns into patents. Every patent gives +${pb}% income forever and can be spent on permanent perks.`,
            )}
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Box label={L("Патентов", "Patents")} value={fmt(s.patents, 0)} icon="📜" />
            <Box label={L("Всего получено", "Total earned")} value={fmt(s.patentsTotal, 0)} icon="🧾" />
            <Box label={L("Реорганизаций", "Reorgs")} value={fmt(s.rebirths, 0)} icon="♻️" />
          </div>
          <div className="card p-3 text-xs">
            <div className="flex justify-between"><span className="text-mute">{L("Бонус патентов", "Patent bonus")}</span><b className="num text-good">+{fmt(s.patentsTotal * pb, 0)}%</b></div>
            <div className="mt-1 flex justify-between"><span className="text-mute">{L("Бонус реорганизаций", "Reorg bonus")}</span><b className="num text-good">+{fmt(s.rebirths * 5, 0)}%</b></div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-mute">
              <span>{L("До следующего патента", "To next patent")}</span>
              <span className="num">{fmt(s.runEarned)} / {fmt(nextAt)} ⚙️</span>
            </div>
            <div className="bar h-3"><i style={{ width: `${pct * 100}%` }} /></div>
          </div>
          <button className="btn btn-gold w-full !py-3 text-base" disabled={gain < 1} onClick={ask}>
            ♻️ {gain >= 1 ? `${L("Реорганизовать", "Reorganize")}: +${fmt(gain, 0)} 📜` : L(`Нужно заработать ${fmt(1e9)} ⚙️ за забег`, `Earn ${fmt(1e9)} ⚙️ in a single run`)}
          </button>
        </div>
      </div>

      <Title eyebrow={`13 / ${L("постоянные перки", "permanent perks")}`} title={`📜 ${L("ДЕРЕВО ПАТЕНТОВ", "PATENT TREE")}`} right={<span className="chip">{L("Доступно", "Available")}: {s.patents} 📜</span>} />
      <div className="grid gap-2 sm:grid-cols-2">
        {perks.map((p) => {
          const own = s.perks.includes(p.id);
          const can = !own && s.patents >= p.cost;
          return (
            <button key={p.id} disabled={own} onClick={() => game.buyPerk(p.id)} className={`card flex items-center gap-3 p-2.5 text-left transition hover:bg-white/[.07] ${can ? "afford" : ""} ${own ? "!border-good/40 bg-good/[.05]" : ""}`}>
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl">{p.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">{pick([p.ru, p.en])}</p>
                <p className="text-[11px] leading-snug text-mute">{perkDesc(p)}</p>
              </div>
              <div className={`num shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-extrabold ${own ? "text-good" : can ? "bg-gradient-to-b from-accent2 to-accent text-black/85" : "bg-black/35 text-mute"}`}>
                {own ? "✔" : `${p.cost} 📜`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Box({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="card px-2 py-2">
      <p className="text-lg leading-none">{icon}</p>
      <p className="num mt-1 text-lg font-extrabold leading-none">{value}</p>
      <p className="mt-1 truncate text-[10px] uppercase tracking-wider text-mute">{label}</p>
    </div>
  );
}
