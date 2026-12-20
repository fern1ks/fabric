import { DAILY_REWARDS, QUEST_BONUS, levelReward } from "../game/data";
import { fmt } from "../game/format";
import { L } from "../game/lang";
import { game, useGame } from "../game/store";
import { Title, rewardText } from "./ui";

function questLabel(id: string, target: number): string {
  if (id === "buy") return L(`Купи ${fmt(target, 0)} зданий`, `Buy ${fmt(target, 0)} buildings`);
  if (id === "earn") return L(`Заработай ${fmt(target)} шестерёнок`, `Earn ${fmt(target)} gears`);
  return L(`Сделай ${fmt(target, 0)} кликов`, `Make ${fmt(target, 0)} clicks`);
}

export default function TasksTab() {
  const g = useGame();
  const info = g.dailyInfo();
  const quests = g.quests();
  const lv = g.levelInfo();
  const bonusReady = g.questBonusReady();
  const bonusDone = g.state.daily.bonusClaimed;

  return (
    <div className="space-y-5">
      {/* ежедневная награда */}
      <section>
        <Title eyebrow={`04 / ${L("каждый день", "every day")}`} title={`🎁 ${L("ЕЖЕДНЕВНАЯ НАГРАДА", "DAILY REWARD")}`} right={
          <span className="chip">🔥 {L("серия", "streak")}: {info.shown}</span>
        } />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {DAILY_REWARDS.map((r, idx) => {
            const claimed = info.claimedToday ? idx <= info.dayIdx : idx < info.dayIdx;
            const today = idx === info.dayIdx && !info.claimedToday;
            return (
              <div key={idx} className={`card relative flex flex-col items-center gap-1 p-2 text-center ${today ? "afford !border-accent" : ""} ${claimed ? "opacity-55" : ""} ${idx === 6 ? "col-span-2 sm:col-span-1" : ""}`}>
                <span className="text-[10px] font-bold uppercase tracking-wider text-mute">{L("День", "Day")} {idx + 1}</span>
                <span className="text-2xl">{r.crates && r.bolts ? "🎉" : r.crates ? "📦" : r.bolts ? "🔩" : "⚙️"}</span>
                <span className="text-[10px] leading-tight text-mute">{rewardText(r)}</span>
                {claimed && <span className="absolute right-1 top-1 text-xs text-good">✔</span>}
              </div>
            );
          })}
        </div>
        <button className="btn btn-gold mt-3 w-full" disabled={info.claimedToday} onClick={() => game.claimDaily()}>
          {info.claimedToday ? L("Награда получена — приходи завтра", "Reward claimed — come back tomorrow") : `${L("Забрать награду", "Claim reward")}: ${rewardText(DAILY_REWARDS[info.dayIdx])}`}
        </button>
      </section>

      {/* задания */}
      <section>
        <Title eyebrow={`05 / ${L("наряд-заказы", "work orders")}`} title={`📋 ${L("ЗАДАНИЯ ДНЯ", "DAILY TASKS")}`} />
        <div className="grid gap-2">
          {quests.map((q) => (
            <div key={q.id} className={`card flex items-center gap-3 p-3 ${q.done && !q.claimed ? "afford" : ""}`}>
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl">{q.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{questLabel(q.id, q.target)}</p>
                <div className="bar my-1.5"><i style={{ width: `${(q.cur / q.target) * 100}%` }} /></div>
                <p className="num text-[11px] text-mute">{fmt(q.cur, 0)} / {fmt(q.target, 0)} · {rewardText(q.reward)}</p>
              </div>
              <button className="btn btn-primary shrink-0" disabled={!q.done || q.claimed} onClick={() => game.claimQuest(q.id)}>
                {q.claimed ? "✔" : L("Забрать", "Claim")}
              </button>
            </div>
          ))}
          <div className={`card flex items-center gap-3 border-dashed p-3 ${bonusReady ? "afford" : ""}`}>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-black/30 text-2xl">🏆</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{L("Бонус за все задания", "All-tasks bonus")}</p>
              <p className="text-[11px] text-mute">{rewardText(QUEST_BONUS)}</p>
            </div>
            <button className="btn btn-gold shrink-0" disabled={!bonusReady} onClick={() => game.claimQuestBonus()}>
              {bonusDone ? "✔" : L("Забрать", "Claim")}
            </button>
          </div>
        </div>
      </section>

      {/* уровень компании */}
      <section>
        <Title eyebrow={`06 / ${L("карьера", "career")}`} title={`🎖️ ${L("УРОВЕНЬ КОМПАНИИ", "COMPANY LEVEL")} ${lv.level}`} />
        <div className="card p-3">
          <div className="mb-1 flex justify-between text-xs text-mute">
            <span>{L("Опыт даёт клики, покупки, задания и контейнеры", "XP comes from clicks, purchases, tasks and crates")}</span>
            <span className="num">{Math.floor(lv.into)} / {lv.need}</span>
          </div>
          <div className="bar h-3"><i style={{ width: `${lv.pct * 100}%` }} /></div>
          <p className="mt-2 text-xs text-mute">⚡ {L("Каждый уровень даёт +1% к производству", "Every level gives +1% production")}</p>
          <div className="mt-3 grid gap-1.5">
            {[1, 2, 3, 4, 5].map((k) => {
              const l = lv.level + k;
              return (
                <div key={l} className="flex items-center justify-between rounded-lg bg-black/20 px-3 py-1.5 text-xs">
                  <span className="font-bold">{L("Уровень", "Level")} {l}</span>
                  <span className="text-mute">{rewardText(levelReward(l))}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
