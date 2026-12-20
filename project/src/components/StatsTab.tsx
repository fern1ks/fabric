import { ACHIEVEMENTS, BUILDINGS, UPGRADES } from "../game/data";
import { fmt, fmtTime } from "../game/format";
import { L } from "../game/lang";
import { useGame } from "../game/store";
import { Hint, Title } from "./ui";

export default function StatsTab() {
  const g = useGame();
  const s = g.state;
  const ranking = g.ranking();
  const me = ranking.find((r) => r.you)!;
  const rows: [string, string][] = [
    [L("Время в игре", "Play time"), fmtTime(s.playTime)],
    [L("Начало игры", "Started"), new Date(s.startedAt).toLocaleDateString(s.settings.lang === "ru" ? "ru-RU" : "en-US")],
    [L("Заработано за всё время", "Total earned"), fmt(s.totalEarned)],
    [L("Заработано за этот забег", "Earned this run"), fmt(s.runEarned)],
    [L("Всего кликов", "Total clicks"), fmt(s.totalClicks, 0)],
    [L("Критических кликов", "Critical clicks"), fmt(s.critClicks, 0)],
    [L("Лучший клик", "Best click"), fmt(s.maxClickGain, 1)],
    [L("Зданий куплено", "Buildings bought"), fmt(s.buildingsBought, 0)],
    [L("Улучшений изучено", "Upgrades researched"), `${s.upgrades.length} / ${UPGRADES.length}`],
    [L("Золотых шестерён", "Golden gears caught"), fmt(s.goldenClicked, 0)],
    [L("Овердрайвов", "Overdrives"), fmt(s.overdrives, 0)],
    [L("Контейнеров открыто", "Crates opened"), fmt(s.cratesOpened, 0)],
    [L("Заданий выполнено", "Tasks completed"), fmt(s.questsCompleted, 0)],
    [L("Реорганизаций", "Reorganizations"), fmt(s.rebirths, 0)],
    [L("Достижений", "Achievements"), `${s.achievements.length} / ${ACHIEVEMENTS.length}`],
    [L("Типов зданий", "Building types"), `${s.owned.filter((n) => n > 0).length} / ${BUILDINGS.length}`],
  ];
  return (
    <div className="space-y-5">
      <section>
        <Title eyebrow={`14 / ${L("конкуренты", "competitors")}`} title={`🏅 ${L("РЕЙТИНГ КОМПАНИЙ", "COMPANY RANKING")}`} right={<span className="chip">{L("Твоё место", "Your rank")}: #{me.rank}</span>} />
        <div className="grid gap-1.5">
          {ranking.map((r) => (
            <div key={r.name + r.rank} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${r.you ? "border-accent bg-accent/10 shadow-[0_0_18px_-6px_rgba(var(--glow),.8)]" : "border-line bg-white/[.03]"}`}>
              <span className={`h-display w-8 text-center text-lg font-bold ${r.rank === 1 ? "text-yellow-300" : r.rank === 2 ? "text-slate-300" : r.rank === 3 ? "text-orange-400" : "text-mute"}`}>
                {r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}
              </span>
              <span className={`min-w-0 flex-1 truncate text-sm ${r.you ? "font-extrabold" : "font-semibold"}`}>{r.name} {r.you && <span className="chip !bg-accent/25 text-accent">{L("ТЫ", "YOU")}</span>}</span>
              <span className="num text-sm font-bold text-mute">{fmt(r.score)} ⚙️</span>
            </div>
          ))}
        </div>
        <div className="mt-2">
          <Hint>{L("Рейтинг идёт по общей выручке за всё время. Конкуренты — симулированные корпорации, которые растут вместе со временем. Назови компанию в настройках!", "Ranking is by lifetime revenue. Competitors are simulated corporations that grow over time. Rename your company in settings!")}</Hint>
        </div>
      </section>

      <section>
        <Title eyebrow={`15 / ${L("отчётность", "reporting")}`} title={`📊 ${L("СТАТИСТИКА", "STATISTICS")}`} />
        <div className="card divide-y divide-white/5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="text-mute">{k}</span>
              <b className="num text-right">{v}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
