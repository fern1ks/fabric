import { fmt } from "./format";
import { L } from "./lang";
import type { BuffKey, GameState, Reward } from "./types";

const sig = (x: number, d = 2) => Number(x.toPrecision(d));

/* ───────────────────────── ЗДАНИЯ ───────────────────────── */

export interface BuildingDef {
  id: number;
  icon: string;
  ru: string;
  en: string;
  dRu: string;
  dEn: string;
  cost: number;
  cps: number;
  growth: number;
  tier: number;
}

const RAW_BUILDINGS: [string, string, string, string, string][] = [
  ["👷", "Подмастерье", "Apprentice", "Крутит рукоятки и усиливает каждый твой клик", "Cranks the handles and boosts every click"],
  ["🔧", "Токарный станок", "Lathe", "Точит детали без перекуров", "Turns out parts without any breaks"],
  ["📦", "Конвейер", "Conveyor Belt", "Бесконечная лента, бесконечные шестерёнки", "An endless belt of endless gears"],
  ["🏗️", "Кран-балка", "Overhead Crane", "Таскает тяжёлые заготовки по цеху", "Hauls heavy blanks across the floor"],
  ["🤖", "Робот-сварщик", "Welding Robot", "Искры летят, план растёт", "Sparks fly, output grows"],
  ["♨️", "Паровая машина", "Steam Engine", "Старая школа и мощный гудок", "Old school with a mighty whistle"],
  ["🔥", "Литейный цех", "Foundry", "Жидкий металл в промышленных масштабах", "Molten metal on an industrial scale"],
  ["⚡", "Электростанция", "Power Plant", "Энергия для всей промзоны", "Power for the entire industrial zone"],
  ["🛢️", "Нефтеперегонка", "Refinery", "Чёрное золото превращается в пластик", "Black gold turns into plastic"],
  ["🚛", "Логистический хаб", "Logistics Hub", "Грузовики едут день и ночь", "Trucks roll day and night"],
  ["🧪", "Химический реактор", "Chemical Reactor", "Реакции, которые не стоит повторять дома", "Reactions you should not try at home"],
  ["🖨️", "Ферма 3D-принтеров", "3D Print Farm", "Печатает всё, даже сами принтеры", "Prints everything, even more printers"],
  ["🧠", "ИИ-диспетчер", "AI Dispatcher", "Оптимизирует цех быстрее, чем ты моргаешь", "Optimizes the plant faster than you blink"],
  ["⛏️", "Карьерный комбайн", "Mining Rig", "Грызёт горы ради руды", "Chews through mountains for ore"],
  ["☢️", "Атомный реактор", "Nuclear Reactor", "Зелёное свечение — признак прогресса", "A green glow is a sign of progress"],
  ["🛰️", "Орбитальная сборка", "Orbital Assembly", "Конвейер без гравитации", "A zero-gravity assembly line"],
  ["🔬", "Нанофабрика", "Nanofactory", "Миллиард крошечных рабочих", "A billion tiny workers"],
  ["🌋", "Геотермальный комплекс", "Geothermal Complex", "Энергия из недр планеты", "Energy from the planet's core"],
  ["🚀", "Космоверфь", "Spaceyard", "Собирает флоты для новой эры", "Builds fleets for a new era"],
  ["🌙", "Лунная база", "Lunar Foundry", "Литьё в низкой гравитации", "Casting in low gravity"],
  ["☄️", "Астероидный добытчик", "Asteroid Miner", "Ловит кометы ради редких металлов", "Catches comets for rare metals"],
  ["🧬", "Био-кузница", "Bio-Forge", "Живые станки, которые сами растут", "Living machines that grow by themselves"],
  ["⚛️", "Синтезатор материи", "Matter Synthesizer", "Собирает атомы по чертежу", "Assembles atoms from a blueprint"],
  ["🌞", "Рой Дайсона", "Dyson Swarm", "Вся энергия звезды — в твой цех", "All of a star's energy for your plant"],
  ["🕳️", "Двигатель чёрной дыры", "Black Hole Engine", "Затягивает сырьё и выплёвывает шестерёнки", "Sucks in raw material, spits out gears"],
  ["🌀", "Квантовый конвейер", "Quantum Line", "Производит товар до того, как ты его заказал", "Makes goods before you order them"],
  ["⏳", "Временной цех", "Time Workshop", "Вчерашняя смена работает на завтра", "Yesterday's shift works for tomorrow"],
  ["🌌", "Галактический завод", "Galactic Plant", "Цеха размером со звёздные системы", "Workshops the size of star systems"],
  ["🔮", "Фабрика мультивселенной", "Multiverse Factory", "Берёт ресурсы из параллельных реальностей", "Pulls resources from parallel realities"],
  ["♾️", "Абсолютная Фабрика", "The Absolute Factory", "Фабрика, которая производит фабрики", "The factory that builds factories"],
];

export const BUILDINGS: BuildingDef[] = RAW_BUILDINGS.map((r, i) => {
  const cost = i === 0 ? 15 : sig(15 * Math.pow(7.4, i), 2);
  const cps = i === 0 ? 0.5 : sig(cost / (60 * Math.pow(1.27, i)), 2);
  return { id: i, icon: r[0], ru: r[1], en: r[2], dRu: r[3], dEn: r[4], cost, cps, growth: 1.15, tier: Math.floor(i / 5) };
});

export const CLICK_PER_APPRENTICE = 0.1;

export const RARITIES = [
  { ru: "Обычное", en: "Common", color: "#9fb0c4" },
  { ru: "Необычное", en: "Uncommon", color: "#5ee08a" },
  { ru: "Редкое", en: "Rare", color: "#5aa9ff" },
  { ru: "Эпическое", en: "Epic", color: "#c07cff" },
  { ru: "Легендарное", en: "Legendary", color: "#ffa534" },
  { ru: "Мифическое", en: "Mythic", color: "#ff5cc8" },
];

/* ───────────────────────── УЛУЧШЕНИЯ ───────────────────────── */

export type UpKind = "bld" | "click" | "clickpct" | "global" | "crit" | "critmult" | "golden" | "goldendur" | "auto" | "overdrive";

export interface UpgradeDef {
  id: string;
  kind: UpKind;
  b?: number;
  icon: string;
  ru: string;
  en: string;
  cost: number;
  need: number;
  val: number;
}

export const MILESTONES = [1, 10, 25, 50, 100, 150, 200, 250, 300];
const MCOST = [10, 50, 500, 5e4, 5e6, 5e8, 5e10, 5e12, 5e14];
const TIER_RU = ["Смазка", "Усиленный привод", "Турбонаддув", "Автоматика", "Нейроуправление", "Квантовая настройка", "Сверхпроводники", "Тёмная материя", "Абсолют"];
const TIER_EN = ["Lubricant", "Reinforced Drive", "Turbocharger", "Automation", "Neural Control", "Quantum Tuning", "Superconductors", "Dark Matter", "Absolute"];

type Row = [string, string, number, number];

const CLICK_ROWS: Row[] = [
  ["Стальные перчатки", "Steel Gloves", 100, 2],
  ["Эргономичные рычаги", "Ergonomic Levers", 5e3, 2],
  ["Гидроусилитель", "Hydraulic Booster", 5e5, 2],
  ["Экзоскелет", "Exoskeleton", 5e7, 2],
  ["Нейроинтерфейс", "Neural Link", 5e9, 2],
  ["Силовая броня", "Power Armor", 5e11, 2],
  ["Гравитационные перчатки", "Gravity Gloves", 5e13, 2],
];
const CLICKPCT_ROWS: Row[] = [
  ["Умные манипуляторы", "Smart Manipulators", 5e3, 0.002],
  ["Синхронизация линий", "Line Sync", 5e5, 0.004],
  ["Сквозная автоматизация", "End-to-End Automation", 5e7, 0.006],
  ["Цифровой двойник", "Digital Twin", 5e9, 0.01],
  ["Резонансный привод", "Resonance Drive", 5e11, 0.015],
  ["Квантовая запутанность", "Quantum Entanglement", 5e13, 0.02],
  ["Мозг завода", "Factory Brain", 5e16, 0.03],
  ["Сингулярность клика", "Click Singularity", 5e19, 0.04],
];
const GLOBAL_ROWS: Row[] = [
  ["Профсоюз", "Trade Union", 1e3, 0.03],
  ["Ночные смены", "Night Shifts", 1e5, 0.05],
  ["Кайдзен", "Kaizen", 1e7, 0.08],
  ["Бережливое производство", "Lean Production", 1e9, 0.1],
  ["Индустрия 4.0", "Industry 4.0", 1e11, 0.15],
  ["Цифровая экономика", "Digital Economy", 1e13, 0.2],
  ["Глобальные поставки", "Global Supply", 1e15, 0.25],
  ["Планетарный синдикат", "Planetary Syndicate", 1e18, 0.3],
  ["Звёздная империя", "Stellar Empire", 1e21, 0.4],
  ["Бог машин", "Machine God", 1e24, 0.5],
];
const CRIT_ROWS: Row[] = [
  ["Острый глаз", "Sharp Eye", 2e3, 0.02],
  ["Лазерный прицел", "Laser Sight", 2e5, 0.02],
  ["Предиктивный анализ", "Predictive Analysis", 2e7, 0.03],
  ["Удача инженера", "Engineer's Luck", 2e9, 0.03],
  ["Квантовая удача", "Quantum Luck", 2e11, 0.05],
];
const CRITMULT_ROWS: Row[] = [
  ["Мощный удар", "Heavy Strike", 1e6, 3],
  ["Ударная волна", "Shockwave", 1e10, 4],
  ["Взрывной клик", "Explosive Click", 1e14, 6],
];
const GOLDEN_ROWS: Row[] = [
  ["Золотой радар", "Golden Radar", 1e4, 0.15],
  ["Магнит удачи", "Luck Magnet", 1e8, 0.15],
  ["Детектор золота", "Gold Detector", 1e12, 0.15],
];
const GOLDENDUR_ROWS: Row[] = [
  ["Долгий блеск", "Lingering Glow", 1e6, 5],
  ["Вечный блеск", "Eternal Glow", 1e11, 10],
];
const AUTO_ROWS: Row[] = [
  ["Автоматический палец", "Auto Finger", 5e4, 1],
  ["Сервопривод", "Servo Drive", 5e6, 2],
  ["Нейро-клик", "Neuro Click", 5e8, 3],
  ["Квантовый тап", "Quantum Tap", 5e10, 5],
];
const OVERDRIVE_ROWS: Row[] = [
  ["Радиатор", "Radiator", 1e5, 3],
  ["Жидкий азот", "Liquid Nitrogen", 1e9, 4],
  ["Криосистема", "Cryo System", 1e13, 5],
];

export const UPGRADES: UpgradeDef[] = [];
BUILDINGS.forEach((b) => {
  MILESTONES.forEach((m, k) => {
    UPGRADES.push({
      id: `b${b.id}_${k}`,
      kind: "bld",
      b: b.id,
      icon: b.icon,
      ru: `${TIER_RU[k]}: ${b.ru}`,
      en: `${TIER_EN[k]}: ${b.en}`,
      cost: b.cost * MCOST[k],
      need: m,
      val: 2,
    });
  });
});
function addRows(kind: UpKind, icon: string, rows: Row[], prefix: string, needFactor: number) {
  rows.forEach((r, i) => {
    UPGRADES.push({ id: `${prefix}${i}`, kind, icon, ru: r[0], en: r[1], cost: r[2], need: r[2] * needFactor, val: r[3] });
  });
}
addRows("click", "🧤", CLICK_ROWS, "c", 0.4);
addRows("clickpct", "🦾", CLICKPCT_ROWS, "cp", 0.4);
addRows("global", "📈", GLOBAL_ROWS, "g", 0.4);
addRows("crit", "🎯", CRIT_ROWS, "cr", 0.4);
addRows("critmult", "💥", CRITMULT_ROWS, "cm", 0.4);
addRows("golden", "✨", GOLDEN_ROWS, "go", 0.4);
addRows("goldendur", "⏱️", GOLDENDUR_ROWS, "gd", 0.4);
addRows("auto", "🖱️", AUTO_ROWS, "au", 0.4);
addRows("overdrive", "❄️", OVERDRIVE_ROWS, "od", 0.4);

export const UPGRADE_MAP = new Map<string, UpgradeDef>(UPGRADES.map((u) => [u.id, u]));

export function upgradeDesc(u: UpgradeDef): string {
  const v = u.val;
  switch (u.kind) {
    case "bld": {
      const b = BUILDINGS[u.b!];
      return L(`Производство ×2: ${b.ru}`, `Output ×2: ${b.en}`);
    }
    case "click":
      return L(`Сила клика ×${v}`, `Click power ×${v}`);
    case "clickpct":
      return L(`Клик даёт +${+(v * 100).toFixed(1)}% от дохода в секунду`, `Click adds +${+(v * 100).toFixed(1)}% of your per-second income`);
    case "global":
      return L(`+${Math.round(v * 100)}% ко всему производству`, `+${Math.round(v * 100)}% to all production`);
    case "crit":
      return L(`+${Math.round(v * 100)}% шанс критического клика`, `+${Math.round(v * 100)}% critical click chance`);
    case "critmult":
      return L(`+${v} к множителю крита`, `+${v} to crit multiplier`);
    case "golden":
      return L(`Золотые шестерни появляются на ${Math.round(v * 100)}% чаще`, `Golden gears appear ${Math.round(v * 100)}% more often`);
    case "goldendur":
      return L(`Золотые шестерни живут на ${v}с дольше`, `Golden gears last ${v}s longer`);
    case "auto":
      return L(`+${v} авто-клик в секунду`, `+${v} auto-click per second`);
    case "overdrive":
      return L(`Овердрайв длится на ${v}с дольше`, `Overdrive lasts ${v}s longer`);
  }
}

/* ───────────────────────── ПАТЕНТЫ (перки) ───────────────────────── */

export type PerkKind = "prod" | "click" | "cost" | "start" | "offline" | "golden" | "crit" | "xp" | "auto" | "heat";

export interface PerkDef {
  id: string;
  kind: PerkKind;
  icon: string;
  ru: string;
  en: string;
  cost: number;
  val: number;
}

export const PERKS: PerkDef[] = [
  { id: "prod1", kind: "prod", icon: "⚡", ru: "Эффективность I", en: "Efficiency I", cost: 1, val: 1.25 },
  { id: "click1", kind: "click", icon: "🧤", ru: "Крепкая хватка", en: "Firm Grip", cost: 1, val: 1.5 },
  { id: "cost1", kind: "cost", icon: "🏷️", ru: "Оптовые закупки", en: "Bulk Orders", cost: 2, val: 0.95 },
  { id: "start1", kind: "start", icon: "💼", ru: "Стартовый капитал", en: "Seed Capital", cost: 2, val: 10000 },
  { id: "off1", kind: "offline", icon: "🌙", ru: "Ночная смена", en: "Night Crew", cost: 3, val: 12 },
  { id: "gold1", kind: "golden", icon: "🧲", ru: "Золотой магнит", en: "Golden Magnet", cost: 3, val: 0.75 },
  { id: "crit1", kind: "crit", icon: "🎯", ru: "Точный механизм", en: "Precision Mechanism", cost: 3, val: 0.05 },
  { id: "xp1", kind: "xp", icon: "🎓", ru: "Корпоративное обучение", en: "Corporate Training", cost: 4, val: 1.5 },
  { id: "auto1", kind: "auto", icon: "🤖", ru: "Робот-кликер", en: "Click Bot", cost: 5, val: 2 },
  { id: "heat1", kind: "heat", icon: "🌡️", ru: "Форсаж", en: "Afterburner", cost: 6, val: 2 },
  { id: "prod2", kind: "prod", icon: "⚙️", ru: "Эффективность II", en: "Efficiency II", cost: 8, val: 1.5 },
  { id: "cost2", kind: "cost", icon: "🧾", ru: "Контракты с поставщиками", en: "Supplier Contracts", cost: 10, val: 0.9 },
  { id: "start2", kind: "start", icon: "🏦", ru: "Венчурный фонд", en: "Venture Fund", cost: 12, val: 5e6 },
  { id: "off2", kind: "offline", icon: "🛌", ru: "Автономный цех", en: "Autonomous Plant", cost: 12, val: 24 },
  { id: "click2", kind: "click", icon: "🦾", ru: "Усиленный кулак", en: "Power Fist", cost: 20, val: 3 },
  { id: "prod3", kind: "prod", icon: "🔥", ru: "Эффективность III", en: "Efficiency III", cost: 25, val: 2 },
  { id: "crit2", kind: "crit", icon: "💎", ru: "Алмазный резец", en: "Diamond Cutter", cost: 30, val: 0.1 },
  { id: "prod4", kind: "prod", icon: "🌟", ru: "Эффективность IV", en: "Efficiency IV", cost: 100, val: 3 },
];
export const PERK_MAP = new Map(PERKS.map((p) => [p.id, p]));

export function perkDesc(p: PerkDef): string {
  const v = p.val;
  switch (p.kind) {
    case "prod":
      return L(`×${v} к производству`, `×${v} production`);
    case "click":
      return L(`×${v} к силе клика`, `×${v} click power`);
    case "cost":
      return L(`Здания дешевле на ${Math.round((1 - v) * 100)}%`, `Buildings ${Math.round((1 - v) * 100)}% cheaper`);
    case "start":
      return L(`Каждый забег стартует с ${fmt(v)} шестерёнок`, `Every run starts with ${fmt(v)} gears`);
    case "offline":
      return L(`Офлайн-доход копится до ${v} ч`, `Offline income accrues up to ${v} h`);
    case "golden":
      return L(`Золотые шестерни появляются на ${Math.round((1 - v) * 100)}% чаще`, `Golden gears appear ${Math.round((1 - v) * 100)}% more often`);
    case "crit":
      return L(`+${Math.round(v * 100)}% шанс крита`, `+${Math.round(v * 100)}% crit chance`);
    case "xp":
      return L(`×${v} опыта компании`, `×${v} company XP`);
    case "auto":
      return L(`+${v} авто-клика в секунду`, `+${v} auto-clicks per second`);
    case "heat":
      return L(`Бонус разгона ×${v}`, `Heat bonus ×${v}`);
  }
}

/* ───────────────────────── БАФЫ ───────────────────────── */

export interface BuffDef {
  icon: string;
  ru: string;
  en: string;
  prod?: number;
  click?: number;
  auto?: number;
  color: string;
}

export const BUFFS: Record<BuffKey, BuffDef> = {
  frenzy: { icon: "🔥", ru: "Ускорение", en: "Frenzy", prod: 7, color: "#ff7a1a" },
  rush: { icon: "🚨", ru: "Час пик", en: "Rush Hour", prod: 5, color: "#ff4d6d" },
  clickstorm: { icon: "⚡", ru: "Клик-шторм", en: "Click Storm", click: 50, color: "#ffe14a" },
  overdrive: { icon: "🌡️", ru: "Овердрайв", en: "Overdrive", click: 3, color: "#ff5a36" },
  turbo: { icon: "🚀", ru: "Турбо", en: "Turbo", prod: 2, color: "#5ad1ff" },
  power: { icon: "💪", ru: "Сила", en: "Power", click: 3, color: "#c07cff" },
  autoclick: { icon: "🤖", ru: "Автоклик", en: "Auto Click", auto: 10, color: "#5ee08a" },
};

export function buffDesc(k: BuffKey): string {
  const b = BUFFS[k];
  if (b.prod) return L(`Производство ×${b.prod}`, `Production ×${b.prod}`);
  if (b.click) return L(`Клик ×${b.click}`, `Click ×${b.click}`);
  return L(`${b.auto} кликов в секунду`, `${b.auto} clicks per second`);
}

export interface BoltItem {
  id: string;
  icon: string;
  ru: string;
  en: string;
  dRu: string;
  dEn: string;
  cost: number;
  kind: "buff" | "skip" | "crate";
  key?: BuffKey;
  dur?: number;
  hours?: number;
}

export const BOLT_ITEMS: BoltItem[] = [
  { id: "turbo", icon: "🚀", ru: "Турбо-режим", en: "Turbo Mode", dRu: "Производство ×2 на 5 минут", dEn: "Production ×2 for 5 minutes", cost: 3, kind: "buff", key: "turbo", dur: 300 },
  { id: "power", icon: "💪", ru: "Силовой режим", en: "Power Mode", dRu: "Клик ×3 на 5 минут", dEn: "Click ×3 for 5 minutes", cost: 3, kind: "buff", key: "power", dur: 300 },
  { id: "autoclick", icon: "🤖", ru: "Робот-кликер", en: "Click Bot", dRu: "10 авто-кликов в секунду, 2 минуты", dEn: "10 auto-clicks per second for 2 minutes", cost: 4, kind: "buff", key: "autoclick", dur: 120 },
  { id: "crate", icon: "📦", ru: "Контейнер", en: "Supply Crate", dRu: "Случайная награда внутри", dEn: "A random reward inside", cost: 5, kind: "crate" },
  { id: "skip1", icon: "⏩", ru: "Перемотка на 1 час", en: "1 Hour Skip", dRu: "Мгновенно получи доход за 1 час", dEn: "Instantly get 1 hour of income", cost: 8, kind: "skip", hours: 1 },
  { id: "skip6", icon: "⏭️", ru: "Перемотка на 6 часов", en: "6 Hour Skip", dRu: "Мгновенно получи доход за 6 часов", dEn: "Instantly get 6 hours of income", cost: 40, kind: "skip", hours: 6 },
];

/* ───────────────────────── УРОВЕНЬ КОМПАНИИ ───────────────────────── */

export const MAX_LEVEL = 200;
export const xpForLevel = (lv: number) => 40 * Math.max(0, lv - 1) * Math.max(0, lv);
export const levelFromXp = (xp: number) => Math.max(1, Math.min(MAX_LEVEL, Math.floor((1 + Math.sqrt(1 + xp / 10)) / 2)));
export const levelReward = (lv: number): Reward => ({
  gearsSec: 45 + lv * 5,
  crates: lv % 2 === 0 ? 1 : 0,
  bolts: lv % 5 === 0 ? 2 + Math.floor(lv / 10) : 0,
});

/* ───────────────────────── СТАДИИ ЗАВОДА ───────────────────────── */

export const STAGES = [
  { at: 0, icon: "🛠️", ru: "Мастерская", en: "Workshop" },
  { at: 1e4, icon: "🔧", ru: "Цех", en: "Shop Floor" },
  { at: 1e8, icon: "🏭", ru: "Фабрика", en: "Factory" },
  { at: 1e12, icon: "🏗️", ru: "Завод", en: "Plant" },
  { at: 1e16, icon: "🌆", ru: "Комбинат", en: "Complex" },
  { at: 1e20, icon: "🛰️", ru: "Мегакомплекс", en: "Megaplex" },
  { at: 1e24, icon: "🌌", ru: "Квантовая фабрика", en: "Quantum Factory" },
];
export const stageOf = (totalEarned: number) => STAGES.reduce((acc, s, i) => (totalEarned >= s.at ? i : acc), 0);

/* ───────────────────────── ДОСТИЖЕНИЯ ───────────────────────── */

export interface AchCtx {
  s: GameState;
  cps: number;
  level: number;
}

export interface AchDef {
  id: string;
  group: string;
  icon: string;
  ru: string;
  en: string;
  desc: () => string;
  goal: number;
  prog: (c: AchCtx) => number;
  reward: Reward;
}

interface AchGroup {
  id: string;
  icon: string;
  goals: number[];
  ru: string[];
  en: string[];
  dRu: (n: number) => string;
  dEn: (n: number) => string;
  prog: (c: AchCtx) => number;
}

const GROUPS: AchGroup[] = [
  {
    id: "clicks", icon: "👆", goals: [1, 100, 1e3, 1e4, 1e5, 1e6],
    ru: ["Первое касание", "Разминка", "Рабочая смена", "Железные пальцы", "Мастер кнопки", "Живой автомат"],
    en: ["First Touch", "Warm-up", "Work Shift", "Iron Fingers", "Button Master", "Living Machine"],
    dRu: (n) => `Сделай ${fmt(n, 0)} кликов`, dEn: (n) => `Click ${fmt(n, 0)} times`,
    prog: (c) => c.s.totalClicks,
  },
  {
    id: "earned", icon: "💰", goals: [1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e27],
    ru: ["Первая выручка", "Миллионер", "Магнат", "Триллионер", "Промышленный титан", "Планетарная держава", "Звёздный синдикат", "Галактическая корпорация", "Бесконечный капитал"],
    en: ["First Revenue", "Millionaire", "Tycoon", "Trillionaire", "Industrial Titan", "Planetary Power", "Stellar Syndicate", "Galactic Corporation", "Infinite Capital"],
    dRu: (n) => `Заработай ${fmt(n)} шестерёнок за всё время`, dEn: (n) => `Earn ${fmt(n)} gears in total`,
    prog: (c) => c.s.totalEarned,
  },
  {
    id: "cps", icon: "⚙️", goals: [1, 100, 1e4, 1e6, 1e8, 1e10, 1e12],
    ru: ["Запуск линии", "Полная загрузка", "Ночная смена", "Заводской гул", "Мегамощность", "Тераваттный цех", "Поток вселенной"],
    en: ["Line Started", "Full Load", "Night Shift", "Factory Hum", "Mega Power", "Terawatt Plant", "Universe Flow"],
    dRu: (n) => `Достигни ${fmt(n)} шестерёнок в секунду`, dEn: (n) => `Reach ${fmt(n)} gears per second`,
    prog: (c) => c.cps,
  },
  {
    id: "buildings", icon: "🏭", goals: [10, 50, 100, 250, 500, 1000],
    ru: ["Малый цех", "Рабочий квартал", "Промзона", "Индустриальный город", "Фабричная держава", "Мир машин"],
    en: ["Small Shop", "Workers' Quarter", "Industrial Zone", "Industrial City", "Factory Nation", "World of Machines"],
    dRu: (n) => `Владей ${fmt(n, 0)} зданиями одновременно`, dEn: (n) => `Own ${fmt(n, 0)} buildings at once`,
    prog: (c) => c.s.owned.reduce((a, b) => a + b, 0),
  },
  {
    id: "variety", icon: "🧩", goals: [3, 6, 10, 15, 20, 25, 30],
    ru: ["Три станка", "Разнообразие", "Универсал", "Полный цикл", "Высокие технологии", "Почти всё", "Каждая машина"],
    en: ["Three Machines", "Variety", "All-rounder", "Full Cycle", "High Tech", "Almost Everything", "Every Machine"],
    dRu: (n) => `Построй ${n} разных типов зданий`, dEn: (n) => `Build ${n} different building types`,
    prog: (c) => c.s.owned.filter((x) => x > 0).length,
  },
  {
    id: "golden", icon: "✨", goals: [1, 10, 50, 200],
    ru: ["Блеск!", "Охотник за блеском", "Золотая лихорадка", "Король золота"],
    en: ["Shiny!", "Shine Hunter", "Gold Rush", "King of Gold"],
    dRu: (n) => `Поймай ${n} золотых шестерён`, dEn: (n) => `Catch ${n} golden gears`,
    prog: (c) => c.s.goldenClicked,
  },
  {
    id: "crit", icon: "💥", goals: [1, 50, 500, 5000],
    ru: ["Точный удар", "Меткий", "Снайпер", "Сверхновая"],
    en: ["Precise Strike", "Sharpshooter", "Sniper", "Supernova"],
    dRu: (n) => `Нанеси ${fmt(n, 0)} критических кликов`, dEn: (n) => `Land ${fmt(n, 0)} critical clicks`,
    prog: (c) => c.s.critClicks,
  },
  {
    id: "prestige", icon: "♻️", goals: [1, 3, 10, 25],
    ru: ["Новая эра", "Реформатор", "Динамо-машина", "Вечный двигатель"],
    en: ["New Era", "Reformer", "Dynamo", "Perpetual Motion"],
    dRu: (n) => `Проведи ${n} реорганизаций`, dEn: (n) => `Reorganize ${n} times`,
    prog: (c) => c.s.rebirths,
  },
  {
    id: "upgrades", icon: "🔬", goals: [1, 10, 50, 100],
    ru: ["Первое улучшение", "Инженер", "Изобретатель", "Нобелевский лауреат"],
    en: ["First Upgrade", "Engineer", "Inventor", "Nobel Laureate"],
    dRu: (n) => `Изучи ${n} улучшений в одном забеге`, dEn: (n) => `Research ${n} upgrades in a single run`,
    prog: (c) => c.s.upgrades.length,
  },
  {
    id: "crates", icon: "📦", goals: [1, 10, 50, 100],
    ru: ["Первый груз", "Логист", "Склад-гигант", "Портовый король"],
    en: ["First Cargo", "Logistician", "Mega Warehouse", "Harbor King"],
    dRu: (n) => `Открой ${n} контейнеров`, dEn: (n) => `Open ${n} crates`,
    prog: (c) => c.s.cratesOpened,
  },
  {
    id: "level", icon: "🎖️", goals: [5, 10, 25, 50],
    ru: ["Начальник смены", "Главный инженер", "Директор", "Император индустрии"],
    en: ["Shift Lead", "Chief Engineer", "Director", "Industry Emperor"],
    dRu: (n) => `Достигни ${n} уровня компании`, dEn: (n) => `Reach company level ${n}`,
    prog: (c) => c.level,
  },
  {
    id: "streak", icon: "📅", goals: [3, 7, 30],
    ru: ["Постоянство", "Неделя без прогулов", "Железный график"],
    en: ["Consistency", "A Week Without Skipping", "Iron Schedule"],
    dRu: (n) => `Забирай ежедневную награду ${n} дней подряд`, dEn: (n) => `Claim the daily reward ${n} days in a row`,
    prog: (c) => c.s.daily.streak,
  },
  {
    id: "overdrive", icon: "🔥", goals: [1, 10, 50],
    ru: ["Разгон", "Перегрев", "Реактор клика"],
    en: ["Spin-up", "Overheat", "Click Reactor"],
    dRu: (n) => `Активируй овердрайв ${n} раз`, dEn: (n) => `Trigger overdrive ${n} times`,
    prog: (c) => c.s.overdrives,
  },
  {
    id: "quests", icon: "📋", goals: [5, 25, 100],
    ru: ["Исполнительный", "Надёжный подрядчик", "Генеральный подрядчик"],
    en: ["Dutiful", "Reliable Contractor", "General Contractor"],
    dRu: (n) => `Выполни ${n} ежедневных заданий`, dEn: (n) => `Complete ${n} daily tasks`,
    prog: (c) => c.s.questsCompleted,
  },
];

export const ACHIEVEMENTS: AchDef[] = [];
GROUPS.forEach((g) => {
  g.goals.forEach((goal, k) => {
    ACHIEVEMENTS.push({
      id: `${g.id}_${k}`,
      group: g.id,
      icon: g.icon,
      ru: g.ru[k],
      en: g.en[k],
      desc: () => L(g.dRu(goal), g.dEn(goal)),
      goal,
      prog: g.prog,
      reward: { gearsSec: 40 * (k + 1), bolts: k >= 2 ? 1 + Math.floor(k / 2) : 0, crates: k % 2 === 1 ? 1 : 0, xp: 20 + k * 12 },
    });
  });
});
export const ACH_BONUS = 0.005;

/* ───────────────────────── КОСМЕТИКА ───────────────────────── */

export interface Palette {
  a: string;
  b: string;
  c: string;
  glow: string;
}
export interface SkinDef {
  id: string;
  ru: string;
  en: string;
  cost: number;
  cur: "gears" | "bolts";
  pal: Palette;
}

export const SKINS: SkinDef[] = [
  { id: "steel", ru: "Сталь", en: "Steel", cost: 0, cur: "gears", pal: { a: "#a9bad0", b: "#38465c", c: "#eaf2ff", glow: "#ffa02e" } },
  { id: "copper", ru: "Медь", en: "Copper", cost: 5e4, cur: "gears", pal: { a: "#f59a55", b: "#7c2d12", c: "#ffe2c6", glow: "#ffd84a" } },
  { id: "neon", ru: "Неон", en: "Neon", cost: 5e7, cur: "gears", pal: { a: "#4cf0ff", b: "#34187f", c: "#e6fdff", glow: "#ff3df2" } },
  { id: "toxic", ru: "Токсик", en: "Toxic", cost: 5e9, cur: "gears", pal: { a: "#9dff4a", b: "#1f5a16", c: "#f0ffd0", glow: "#e6ff3a" } },
  { id: "ice", ru: "Криогенный", en: "Cryo", cost: 5e12, cur: "gears", pal: { a: "#9fe4ff", b: "#1d4f8f", c: "#f2fcff", glow: "#6fd0ff" } },
  { id: "lava", ru: "Магма", en: "Magma", cost: 15, cur: "bolts", pal: { a: "#ff6b3d", b: "#4a0f0a", c: "#ffd2a8", glow: "#ffb02e" } },
  { id: "gold", ru: "Золотой", en: "Golden", cost: 25, cur: "bolts", pal: { a: "#ffd24a", b: "#8a5a00", c: "#fff4c2", glow: "#fff08a" } },
  { id: "void", ru: "Пустота", en: "Void", cost: 40, cur: "bolts", pal: { a: "#b27bff", b: "#1a0b3a", c: "#f0e2ff", glow: "#ff7bd5" } },
];
export const SKIN_MAP = new Map(SKINS.map((s) => [s.id, s]));

export interface ThemeDef {
  id: string;
  ru: string;
  en: string;
  cost: number;
  cur: "gears" | "bolts";
  bg: string;
  accent: string;
}
export const THEMES: ThemeDef[] = [
  { id: "forge", ru: "Кузница", en: "Forge", cost: 0, cur: "gears", bg: "#151a24", accent: "#ff9a1f" },
  { id: "cyber", ru: "Киберпанк", en: "Cyberpunk", cost: 2e6, cur: "gears", bg: "#1a1033", accent: "#22e5ff" },
  { id: "steam", ru: "Стимпанк", en: "Steampunk", cost: 2e8, cur: "gears", bg: "#2a1b0f", accent: "#d9a441" },
  { id: "toxic", ru: "Токсичный цех", en: "Toxic Plant", cost: 2e10, cur: "gears", bg: "#0f2a1a", accent: "#7dff3a" },
  { id: "arctic", ru: "Арктика", en: "Arctic", cost: 2e12, cur: "gears", bg: "#0e2638", accent: "#5cd6ff" },
  { id: "crimson", ru: "Багровый", en: "Crimson", cost: 10, cur: "bolts", bg: "#2b0d14", accent: "#ff4d4d" },
  { id: "void", ru: "Бездна", en: "Abyss", cost: 30, cur: "bolts", bg: "#140a24", accent: "#b27bff" },
];

/* ───────────────────────── ЕЖЕДНЕВНЫЕ НАГРАДЫ ───────────────────────── */

export const DAILY_REWARDS: Reward[] = [
  { gearsSec: 600 },
  { crates: 1 },
  { bolts: 2, gearsSec: 1200 },
  { crates: 1, xp: 500 },
  { bolts: 4 },
  { crates: 2 },
  { crates: 3, bolts: 8 },
];

export const QUEST_DEFS = [
  { id: "buy", icon: "🏗️", reward: { crates: 1, xp: 150 } as Reward },
  { id: "earn", icon: "💰", reward: { bolts: 2, xp: 150 } as Reward },
  { id: "click", icon: "👆", reward: { crates: 1, xp: 100 } as Reward },
];
export const QUEST_BONUS: Reward = { crates: 1, bolts: 3, xp: 300 };

/* ───────────────────────── КОНКУРЕНТЫ ───────────────────────── */

export const RIVALS: { name: string; s0: number; p: number }[] = [
  { name: "Ржавый Болт Inc.", s0: 3e3, p: 3.0 },
  { name: "Шестерня и Ко", s0: 2e4, p: 3.4 },
  { name: "Пар-Пром", s0: 1.5e5, p: 3.2 },
  { name: "СтальТрест", s0: 8e5, p: 3.0 },
  { name: "ТитанМеталл", s0: 6e6, p: 3.0 },
  { name: "Нейро-Конвейер", s0: 5e7, p: 2.8 },
  { name: "КвантМаш", s0: 8e8, p: 2.6 },
  { name: "ГигаЗавод", s0: 1e10, p: 2.4 },
  { name: "Орбита-Индастриз", s0: 2e11, p: 2.2 },
  { name: "Мега-Корп «Омега»", s0: 5e13, p: 2.0 },
];
