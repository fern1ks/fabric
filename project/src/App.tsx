import { useEffect, useState } from "react";
import AchievementsTab from "./components/AchievementsTab";
import BuildingsTab from "./components/BuildingsTab";
import ClickerPanel from "./components/ClickerPanel";
import { BuffBar, GoldenGearButton, ResourceStrip, Toasts, TopBar } from "./components/Hud";
import Modals from "./components/Modals";
import ReorgTab from "./components/ReorgTab";
import StatsTab from "./components/StatsTab";
import StorageTab from "./components/StorageTab";
import StyleTab from "./components/StyleTab";
import TasksTab from "./components/TasksTab";
import UpgradesTab from "./components/UpgradesTab";
import { L, pick } from "./game/lang";
import { game, useGame } from "./game/store";
import { ui } from "./game/ui";

type TabId = "click" | "build" | "upgrades" | "tasks" | "awards" | "storage" | "style" | "reorg" | "stats";

const TABS: { id: TabId; icon: string; ru: string; en: string; mobileOnly?: boolean }[] = [
  { id: "click", icon: "👆", ru: "Клик", en: "Click", mobileOnly: true },
  { id: "build", icon: "🏭", ru: "Цех", en: "Plant" },
  { id: "upgrades", icon: "🔬", ru: "Улучшения", en: "Upgrades" },
  { id: "tasks", icon: "📋", ru: "Задания", en: "Tasks" },
  { id: "awards", icon: "🏆", ru: "Награды", en: "Awards" },
  { id: "storage", icon: "📦", ru: "Склад", en: "Storage" },
  { id: "style", icon: "🎨", ru: "Стиль", en: "Style" },
  { id: "reorg", icon: "♻️", ru: "Реорг.", en: "Reorg" },
  { id: "stats", icon: "🏅", ru: "Рейтинг", en: "Ranking" },
];

const BADGE_KEY: Partial<Record<TabId, string>> = { upgrades: "upgrades", tasks: "tasks", storage: "storage", reorg: "reorg" };

export default function App() {
  const g = useGame();
  const s = g.state;
  const [tab, setTab] = useState<TabId>("click");
  const badges = g.badges();

  useEffect(() => {
    game.start();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);
  useEffect(() => {
    document.documentElement.lang = s.settings.lang;
    document.title = L("Фабрика — Индустриальный кликер", "Factory — Industrial Clicker");
  }, [s.settings.lang]);

  // клавиатурный клик: Space / Enter
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (e.repeat) return;
      if (ui.settings || ui.confirm || game.crateResult || game.offline) return;
      if (t && t.tagName === "BUTTON" && !t.classList.contains("machine-btn") && t.matches(":focus-visible")) return;
      e.preventDefault();
      if (t && t.tagName === "BUTTON" && !t.classList.contains("machine-btn")) t.blur();
      window.dispatchEvent(new Event("factory-click"));
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const contentTab: Exclude<TabId, "click"> = tab === "click" ? "build" : tab;
  const content = (() => {
    switch (contentTab) {
      case "build": return <BuildingsTab />;
      case "upgrades": return <UpgradesTab />;
      case "tasks": return <TasksTab />;
      case "awards": return <AchievementsTab />;
      case "storage": return <StorageTab />;
      case "style": return <StyleTab />;
      case "reorg": return <ReorgTab />;
      case "stats": return <StatsTab />;
    }
  })();

  const renderTab = (t: (typeof TABS)[number], bottom?: boolean) => {
    const bk = BADGE_KEY[t.id];
    const n = bk ? badges[bk] : 0;
    const active = tab === t.id || (!bottom && t.id === "build" && tab === "click");
    return (
      <button
        key={t.id}
        onClick={() => setTab(t.id)}
        className={
          bottom
            ? `relative flex min-w-[68px] shrink-0 flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition ${active ? "bg-gradient-to-b from-accent2 to-accent text-black/85" : "text-mute"}`
            : `relative flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold transition ${active ? "bg-gradient-to-b from-accent2 to-accent text-black/85 shadow-[0_6px_16px_-8px_rgba(var(--glow),.9)]" : "text-mute hover:bg-white/10 hover:text-ink"}`
        }
      >
        <span className={bottom ? "text-xl leading-none" : "text-base"}>{t.icon}</span>
        <span>{pick([t.ru, t.en])}</span>
        {n > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#ff3d5a] px-1 text-[9px] font-extrabold text-white shadow">{n > 99 ? "99+" : n}</span>
        )}
      </button>
    );
  };

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      <TopBar onSettings={() => ui.openSettings(true)} />
      <ResourceStrip />
      <BuffBar />

      <main className="min-h-0 flex-1 px-3 pb-24 pt-3 lg:grid lg:grid-cols-[minmax(360px,5fr)_7fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-3 lg:px-4 lg:pb-4">
        <div className={`${tab === "click" ? "block" : "hidden"} scroll-thin min-h-0 lg:block lg:overflow-y-auto lg:pr-1`}>
          <ClickerPanel />
        </div>
        <section className={`panel ${tab === "click" ? "hidden" : "flex"} min-h-0 flex-col lg:flex`}>
          <nav className="no-scrollbar hidden gap-1.5 overflow-x-auto border-b border-line p-2 lg:flex">
            {TABS.filter((t) => !t.mobileOnly).map((t) => renderTab(t))}
          </nav>
          <div key={contentTab} className="fade-in scroll-thin min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            {content}
          </div>
        </section>
      </main>

      <nav className="no-scrollbar fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t border-line bg-[#0b0e14]/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md lg:hidden">
        {TABS.map((t) => renderTab(t, true))}
      </nav>

      <GoldenGearButton />
      <Toasts />
      <Modals />
    </div>
  );
}
