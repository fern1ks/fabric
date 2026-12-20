import type { ReactNode } from "react";
import { fmt, fmtTime } from "../game/format";
import { L } from "../game/lang";
import type { Reward } from "../game/types";

export function Title({ eyebrow, title, right }: { eyebrow: string; title: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="h-display text-xl font-bold leading-tight sm:text-2xl">{title}</h2>
      </div>
      {right}
    </div>
  );
}

export function rewardText(r: Reward): string {
  const p: string[] = [];
  if (r.gears) p.push(`⚙️ ${fmt(r.gears)}`);
  if (r.gearsSec) p.push(`⚙️ ${fmtTime(r.gearsSec)} ${L("дохода", "income")}`);
  if (r.bolts) p.push(`🔩 ${r.bolts}`);
  if (r.crates) p.push(`📦 ${r.crates}`);
  if (r.xp) p.push(`🎓 ${r.xp} XP`);
  return p.join(" · ");
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-line bg-black/20 p-3 text-xs leading-relaxed text-mute">{children}</p>;
}
