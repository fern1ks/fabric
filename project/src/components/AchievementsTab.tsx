import { useState } from "react";
import { ACHIEVEMENTS, ACH_BONUS } from "../game/data";
import { fmt } from "../game/format";
import { L, pick } from "../game/lang";
import { useGame } from "../game/store";
import { Title, rewardText } from "./ui";

type Filter = "all" | "open" | "done";

export default function AchievementsTab() {
  const g = useGame();
  const s = g.state;
  const [filter, setFilter] = useState<Filter>("all");
  const ctx = { s, cps: g.d.cps, level: g.d.level };
  const done = new Set(s.achievements);
  const list = ACHIEVEMENTS.filter((a) => (filter === "all" ? true : filter === "done" ? done.has(a.id) : !done.has(a.id)));

  return (
    <div className="space-y-3">
      <Title
        eyebrow={`07 / ${L("зал славы", "hall of fame")}`}
        title={`🏆 ${L("ДОСТИЖЕНИЯ", "ACHIEVEMENTS")}`}
        right={<span className="chip">{s.achievements.length}/{ACHIEVEMENTS.length} · +{(s.achievements.length * ACH_BONUS * 100).toFixed(1)}% {L("к доходу", "income")}</span>}
      />
      <div className="bar h-3"><i style={{ width: `${(s.achievements.length / ACHIEVEMENTS.length) * 100}%` }} /></div>
      <div className="flex gap-1.5">
        {(["all", "open", "done"] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`btn !px-3 !py-1.5 !text-xs ${filter === f ? "btn-primary" : ""}`}>
            {f === "all" ? L("Все", "All") : f === "open" ? L("В процессе", "In progress") : L("Получено", "Done")}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((a) => {
          const ok = done.has(a.id);
          const cur = Math.min(a.goal, a.prog(ctx));
          return (
            <div key={a.id} className={`card flex items-center gap-3 p-2.5 ${ok ? "!border-yellow-400/50 bg-yellow-400/[.06]" : ""}`}>
              <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border text-2xl ${ok ? "border-yellow-400/60 bg-yellow-400/10" : "border-line bg-black/30 grayscale"}`}>{a.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">{pick([a.ru, a.en])} {ok && <span className="text-yellow-300">✔</span>}</p>
                <p className="text-[11px] leading-snug text-mute">{a.desc()}</p>
                {!ok ? (
                  <>
                    <div className="bar my-1"><i style={{ width: `${(cur / a.goal) * 100}%` }} /></div>
                    <p className="num text-[10px] text-mute">{fmt(cur, 0)} / {fmt(a.goal, 0)} · {rewardText(a.reward)}</p>
                  </>
                ) : (
                  <p className="mt-0.5 text-[10px] text-yellow-200/70">{rewardText(a.reward)}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
