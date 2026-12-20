import { useSyncExternalStore } from "react";
import { audio } from "./audio";
import {
  ACHIEVEMENTS, ACH_BONUS, BOLT_ITEMS, BUFFS, BUILDINGS, CLICK_PER_APPRENTICE, DAILY_REWARDS, PERK_MAP, QUEST_BONUS, QUEST_DEFS,
  RIVALS, SKINS, SKIN_MAP, THEMES, UPGRADES, UPGRADE_MAP, levelFromXp, levelReward, xpForLevel, stageOf, MAX_LEVEL,
} from "./data";
import type { UpgradeDef } from "./data";
import { fmt } from "./format";
import { L, env, pick } from "./lang";
import type { BuffKey, BuyMode, CrateReward, DailyState, GameState, GoldenGear, OfflineReport, Reward, Settings, Toast } from "./types";

const SAVE_KEY = "factory-clicker-save-v1";
const SAVE_EVERY = 4000;
const BASE_OFFLINE_H = 6;
export const MAX_OWNED = 9999;
export const PATENT_BONUS = 0.05;
const BIG_LEVEL_CAP = MAX_LEVEL;

/* ───────── утилиты ───────── */

const num = (v: unknown, d = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : d;
};
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
export const dateKey = (t = Date.now()): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function defaultLang(): "ru" | "en" {
  const l = (typeof navigator !== "undefined" ? navigator.language : "ru").toLowerCase();
  return /^(ru|uk|be|kk)/.test(l) ? "ru" : "en";
}

function freshDaily(): DailyState {
  return {
    date: "", claimed: false, streak: 0, lastClaim: "", buy: 0, earn: 0, click: 0,
    claimedQuests: [], targets: { buy: 10, earn: 5000, click: 150 }, bonusClaimed: false,
  };
}

function fresh(): GameState {
  const now = Date.now();
  return {
    v: 1, name: "Моя Фабрика", gears: 0, runEarned: 0, totalEarned: 0, totalClicks: 0, critClicks: 0,
    owned: BUILDINGS.map(() => 0), upgrades: [], buildingsBought: 0, patents: 0, patentsTotal: 0, rebirths: 0, perks: [],
    bolts: 0, crates: 0, cratesOpened: 0, xp: 0, achievements: [], goldenClicked: 0, overdrives: 0, questsCompleted: 0,
    maxClickGain: 0, skin: "steel", skins: ["steel"], theme: "forge", themes: ["forge"], buffs: {}, nextGoldenAt: now + 30000,
    daily: freshDaily(),
    settings: { lang: defaultLang(), sfx: 0.5, music: false, particles: true, notation: "short", buyMode: "1" },
    startedAt: now, savedAt: now, playTime: 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sanitize(raw: any): GameState {
  const s = fresh();
  if (!raw || typeof raw !== "object") return s;
  if (typeof raw.name === "string" && raw.name.trim()) s.name = raw.name.trim().slice(0, 24);
  const floats = ["gears", "runEarned", "totalEarned", "playTime", "xp", "maxClickGain"] as const;
  const ints = ["totalClicks", "critClicks", "buildingsBought", "patents", "patentsTotal", "rebirths", "bolts", "crates", "cratesOpened", "goldenClicked", "overdrives", "questsCompleted"] as const;
  floats.forEach((k) => { s[k] = num(raw[k], s[k]); });
  ints.forEach((k) => { s[k] = Math.floor(num(raw[k], s[k])); });
  s.startedAt = num(raw.startedAt, s.startedAt) || s.startedAt;
  s.savedAt = num(raw.savedAt, Date.now()) || Date.now();
  s.owned = BUILDINGS.map((_, i) => Math.min(MAX_OWNED, Math.floor(num(raw.owned?.[i]))));
  s.upgrades = strArr(raw.upgrades).filter((id) => UPGRADE_MAP.has(id));
  s.perks = strArr(raw.perks).filter((id) => PERK_MAP.has(id));
  const achIds = new Set(ACHIEVEMENTS.map((a) => a.id));
  s.achievements = strArr(raw.achievements).filter((id) => achIds.has(id));
  s.skins = strArr(raw.skins).filter((id) => SKIN_MAP.has(id));
  if (!s.skins.includes("steel")) s.skins.unshift("steel");
  s.skin = typeof raw.skin === "string" && s.skins.includes(raw.skin) ? raw.skin : "steel";
  const themeIds = new Set(THEMES.map((t) => t.id));
  s.themes = strArr(raw.themes).filter((id) => themeIds.has(id));
  if (!s.themes.includes("forge")) s.themes.unshift("forge");
  s.theme = typeof raw.theme === "string" && s.themes.includes(raw.theme) ? raw.theme : "forge";
  s.buffs = {};
  if (raw.buffs && typeof raw.buffs === "object") {
    (Object.keys(BUFFS) as BuffKey[]).forEach((k) => {
      const t = num(raw.buffs[k]);
      if (t > Date.now()) s.buffs[k] = t;
    });
  }
  if (raw.daily && typeof raw.daily === "object") {
    const d = raw.daily;
    s.daily = {
      date: typeof d.date === "string" ? d.date : "",
      claimed: !!d.claimed,
      streak: Math.floor(num(d.streak)),
      lastClaim: typeof d.lastClaim === "string" ? d.lastClaim : "",
      buy: Math.floor(num(d.buy)), earn: num(d.earn), click: Math.floor(num(d.click)),
      claimedQuests: strArr(d.claimedQuests),
      targets: { buy: num(d.targets?.buy, 10) || 10, earn: num(d.targets?.earn, 5000) || 5000, click: num(d.targets?.click, 150) || 150 },
      bonusClaimed: !!d.bonusClaimed,
    };
  }
  if (raw.settings && typeof raw.settings === "object") {
    const r = raw.settings;
    const st: Settings = s.settings;
    if (r.lang === "ru" || r.lang === "en") st.lang = r.lang;
    st.sfx = Math.min(1, num(r.sfx, st.sfx));
    st.music = !!r.music;
    st.particles = r.particles !== false;
    if (r.notation === "sci" || r.notation === "short") st.notation = r.notation;
    if (["1", "10", "100", "max"].includes(r.buyMode)) st.buyMode = r.buyMode;
  }
  return s;
}

/* ───────── производные значения ───────── */

export interface Derived {
  cps: number;
  baseCps: number;
  clickPower: number;
  critChance: number;
  critMult: number;
  autoRate: number;
  costMult: number;
  goldenInterval: number;
  goldenLifeMs: number;
  odDurMs: number;
  offlineH: number;
  xpMult: number;
  heatMult: number;
  startGears: number;
  level: number;
  additive: number;
  permProd: number;
  buffProd: number;
  buffClick: number;
  bm: number[];
  per: number[];
}

const emptyDerived = (): Derived => ({
  cps: 0, baseCps: 0, clickPower: 1, critChance: 0.03, critMult: 5, autoRate: 0, costMult: 1, goldenInterval: 1, goldenLifeMs: 13000,
  odDurMs: 8000, offlineH: BASE_OFFLINE_H, xpMult: 1, heatMult: 1, startGears: 0, level: 1, additive: 1, permProd: 1,
  buffProd: 1, buffClick: 1, bm: BUILDINGS.map(() => 1), per: BUILDINGS.map(() => 0),
});

export interface QuestInfo {
  id: string;
  icon: string;
  reward: Reward;
  target: number;
  cur: number;
  done: boolean;
  claimed: boolean;
}

/* ───────── ИГРА ───────── */

class Game {
  state: GameState = fresh();
  d: Derived = emptyDerived();
  version = 0;
  heat = 0;
  lastClickAt = 0;
  golden: GoldenGear | null = null;
  toasts: Toast[] = [];
  offline: OfflineReport | null = null;
  crateResult: CrateReward | null = null;
  lastSaveAt = Date.now();
  saveError = false;

  private listeners = new Set<() => void>();
  private upSet = new Set<string>();
  private achSet = new Set<string>();
  private lastTick = Date.now();
  private lastUiEmit = 0;
  private lastAch = 0;
  private lastSave = 0;
  private autoAcc = 0;
  private toastId = 0;
  private goldenId = 0;
  private timer: number | null = null;
  private pendingOffline = 0;

  constructor() {
    this.load();
  }

  /* —— подписка —— */
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  getVersion = () => this.version;
  emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  /* —— запуск —— */
  start() {
    if (this.timer !== null) return;
    this.lastTick = Date.now();
    this.timer = window.setInterval(this.tick, 100);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.save();
    });
    window.addEventListener("beforeunload", () => this.save());
    audio.setSfxVolume(this.state.settings.sfx);
    if (this.pendingOffline > 0) {
      const sec = this.pendingOffline;
      this.pendingOffline = 0;
      this.applyOffline(sec);
    }
  }

  /* —— сохранение —— */
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        this.state = sanitize(saved);
        this.pendingOffline = Math.max(0, (Date.now() - this.state.savedAt) / 1000);
      } else {
        this.state = fresh();
      }
    } catch {
      this.state = fresh();
    }
    this.afterStateReplaced();
    this.state.nextGoldenAt = Date.now() + 25000 + Math.random() * 20000;
  }

  private afterStateReplaced() {
    env.lang = this.state.settings.lang;
    env.notation = this.state.settings.notation;
    this.upSet = new Set(this.state.upgrades);
    this.achSet = new Set(this.state.achievements);
    this.heat = 0;
    this.golden = null;
    this.compute();
    this.ensureDaily();
  }

  save() {
    try {
      this.state.savedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      this.lastSaveAt = Date.now();
      this.saveError = false;
    } catch {
      this.saveError = true;
    }
  }

  exportSave(): string {
    this.save();
    const bytes = new TextEncoder().encode(JSON.stringify(this.state));
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }

  importSave(code: string): boolean {
    try {
      const bin = atob(code.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const raw = JSON.parse(new TextDecoder().decode(bytes));
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.owned)) return false;
      this.state = sanitize(raw);
      this.state.savedAt = Date.now();
      this.afterStateReplaced();
      this.save();
      this.toast(L("Сохранение загружено", "Save imported"), "💾", "good");
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  hardReset() {
    const keep = this.state.settings;
    const name = this.state.name;
    localStorage.removeItem(SAVE_KEY);
    this.state = fresh();
    this.state.settings = keep;
    this.state.name = name;
    this.afterStateReplaced();
    this.state.nextGoldenAt = Date.now() + 30000;
    this.save();
    this.emit();
  }

  /* —— расчёты —— */
  buffActive(k: BuffKey, now = Date.now()): boolean {
    return (this.state.buffs[k] ?? 0) > now;
  }

  compute(now = Date.now()) {
    const s = this.state;
    let clickUpg = 1, clickPct = 0, globalAdd = 0, crit = 0.03, critMult = 5, goldenInterval = 1, goldenDur = 0, auto = 0, odDur = 0;
    const bm = BUILDINGS.map(() => 1);
    for (const id of s.upgrades) {
      const u = UPGRADE_MAP.get(id);
      if (!u) continue;
      switch (u.kind) {
        case "bld": bm[u.b!] *= u.val; break;
        case "click": clickUpg *= u.val; break;
        case "clickpct": clickPct += u.val; break;
        case "global": globalAdd += u.val; break;
        case "crit": crit += u.val; break;
        case "critmult": critMult += u.val; break;
        case "golden": goldenInterval *= 1 - u.val; break;
        case "goldendur": goldenDur += u.val; break;
        case "auto": auto += u.val; break;
        case "overdrive": odDur += u.val; break;
      }
    }
    let permProd = 1, permClick = 1, costMult = 1, startGears = 0, offlineH = BASE_OFFLINE_H, xpMult = 1, heatMult = 1;
    for (const id of s.perks) {
      const p = PERK_MAP.get(id);
      if (!p) continue;
      switch (p.kind) {
        case "prod": permProd *= p.val; break;
        case "click": permClick *= p.val; break;
        case "cost": costMult *= p.val; break;
        case "start": startGears += p.val; break;
        case "offline": offlineH = Math.max(offlineH, p.val); break;
        case "golden": goldenInterval *= p.val; break;
        case "crit": crit += p.val; break;
        case "xp": xpMult *= p.val; break;
        case "auto": auto += p.val; break;
        case "heat": heatMult *= p.val; break;
      }
    }
    let buffProd = 1, buffClick = 1, buffAuto = 0;
    (Object.keys(s.buffs) as BuffKey[]).forEach((k) => {
      if ((s.buffs[k] ?? 0) > now) {
        const b = BUFFS[k];
        if (b.prod) buffProd *= b.prod;
        if (b.click) buffClick *= b.click;
        if (b.auto) buffAuto += b.auto;
      }
    });
    const level = levelFromXp(s.xp);
    const additive = 1 + s.patentsTotal * PATENT_BONUS + s.rebirths * 0.05 + (level - 1) * 0.01 + s.achievements.length * ACH_BONUS + globalAdd;
    let raw = 0;
    const per: number[] = [];
    for (let i = 0; i < BUILDINGS.length; i++) {
      const v = s.owned[i] * BUILDINGS[i].cps * bm[i];
      raw += v;
      per.push(v * additive * permProd * buffProd);
    }
    const baseCps = raw * additive * permProd;
    const cps = baseCps * buffProd;
    const clickBase = 1 + s.owned[0] * CLICK_PER_APPRENTICE;
    const clickPower = clickBase * clickUpg * permClick * additive * permProd * buffClick + cps * clickPct;
    const d = this.d;
    d.cps = cps; d.baseCps = baseCps; d.clickPower = clickPower;
    d.critChance = Math.min(0.75, crit); d.critMult = critMult;
    d.autoRate = auto + buffAuto; d.costMult = costMult;
    d.goldenInterval = Math.max(0.15, goldenInterval); d.goldenLifeMs = (13 + goldenDur) * 1000;
    d.odDurMs = (8 + odDur) * 1000; d.offlineH = offlineH; d.xpMult = xpMult; d.heatMult = heatMult;
    d.startGears = startGears; d.level = level; d.additive = additive; d.permProd = permProd;
    d.buffProd = buffProd; d.buffClick = buffClick; d.bm = bm; d.per = per;
  }

  /* —— тосты —— */
  toast(text: string, icon = "ℹ️", kind: Toast["kind"] = "info", ms = 3600) {
    this.toasts.push({ id: ++this.toastId, icon, text, kind, until: Date.now() + ms });
    if (this.toasts.length > 5) this.toasts.shift();
  }

  /* —— валюта и опыт —— */
  addGears(a: number, daily = true) {
    if (!(a > 0)) return;
    const s = this.state;
    s.gears += a; s.runEarned += a; s.totalEarned += a;
    if (daily) s.daily.earn += a;
  }

  addXp(n: number) {
    const s = this.state;
    const before = levelFromXp(s.xp);
    s.xp += n * this.d.xpMult;
    const after = levelFromXp(s.xp);
    if (after > before) {
      this.compute();
      for (let lv = before + 1; lv <= after; lv++) {
        const parts = this.grant(levelReward(lv));
        this.toast(L(`Уровень компании ${lv}! `, `Company level ${lv}! `) + parts.join("  "), "🎖️", "gold", 5000);
      }
      audio.levelUp();
      this.compute();
    }
  }

  grant(r: Reward): string[] {
    const s = this.state;
    const parts: string[] = [];
    const g = (r.gears ?? 0) + (r.gearsSec ? Math.max(r.gearsSec * 0.25, this.d.baseCps * r.gearsSec) : 0);
    if (g > 0) { this.addGears(g, false); parts.push(`+${fmt(g)} ⚙️`); }
    if (r.bolts) { s.bolts += r.bolts; parts.push(`+${r.bolts} 🔩`); }
    if (r.crates) { s.crates += r.crates; parts.push(`+${r.crates} 📦`); }
    if (r.xp) { this.addXp(r.xp); parts.push(`+${r.xp} XP`); }
    return parts;
  }

  /* —— клик —— */
  click(): { gain: number; crit: boolean; od: boolean } {
    const now = Date.now();
    const s = this.state;
    const d = this.d;
    const od = this.buffActive("overdrive", now);
    if (!od) {
      this.heat = Math.min(100, this.heat + 3);
      if (this.heat >= 100) {
        this.activate("overdrive", d.odDurMs / 1000);
        s.overdrives++;
        this.compute(now);
        audio.overdrive();
        this.toast(L(`ОВЕРДРАЙВ! Клик ×${BUFFS.overdrive.click}`, `OVERDRIVE! Click ×${BUFFS.overdrive.click}`), "🌡️", "gold", 3000);
      }
    }
    this.lastClickAt = now;
    const odNow = this.buffActive("overdrive", now);
    const hb = odNow ? 1 : 1 + (this.heat / 100) * 0.5 * d.heatMult;
    const crit = Math.random() < d.critChance;
    const gain = this.d.clickPower * hb * (crit ? d.critMult : 1);
    this.addGears(gain);
    s.totalClicks++;
    s.daily.click++;
    if (crit) s.critClicks++;
    if (gain > s.maxClickGain) s.maxClickGain = gain;
    this.addXp(0.5);
    audio.click(crit, this.heat);
    this.emit();
    return { gain, crit, od: odNow };
  }

  /* —— здания —— */
  unitCost(i: number): number {
    const b = BUILDINGS[i];
    return b.cost * Math.pow(b.growth, this.state.owned[i]) * this.d.costMult;
  }
  costFor(i: number, k: number): number {
    const g = BUILDINGS[i].growth;
    return (this.unitCost(i) * (Math.pow(g, k) - 1)) / (g - 1);
  }
  maxAfford(i: number): number {
    const g = BUILDINGS[i].growth;
    const first = this.unitCost(i);
    const gears = this.state.gears;
    if (gears < first) return 0;
    let k = Math.floor(Math.log(1 + (gears * (g - 1)) / first) / Math.log(g));
    k = Math.min(k, MAX_OWNED - this.state.owned[i]);
    while (k > 0 && this.costFor(i, k) > gears) k--;
    return Math.max(0, k);
  }
  plan(i: number, mode: BuyMode = this.state.settings.buyMode): { qty: number; cost: number; can: boolean } {
    const cap = MAX_OWNED - this.state.owned[i];
    if (cap <= 0) return { qty: 0, cost: 0, can: false };
    let qty = mode === "max" ? this.maxAfford(i) : Number(mode);
    if (mode === "max" && qty <= 0) qty = 1;
    qty = Math.min(qty, cap);
    const cost = this.costFor(i, qty);
    return { qty, cost, can: this.state.gears >= cost };
  }
  buy(i: number): boolean {
    const p = this.plan(i);
    if (!p.can) {
      audio.error();
      return false;
    }
    const s = this.state;
    s.gears -= p.cost;
    s.owned[i] += p.qty;
    s.buildingsBought += p.qty;
    s.daily.buy += p.qty;
    this.compute();
    this.addXp(3 * p.qty);
    audio.buy();
    this.checkAchievements();
    this.emit();
    return true;
  }

  /* —— улучшения —— */
  isUnlocked(u: UpgradeDef): boolean {
    return u.kind === "bld" ? this.state.owned[u.b!] >= u.need : this.state.runEarned >= u.need;
  }
  isBought(id: string) {
    return this.upSet.has(id);
  }
  availableUpgrades(): UpgradeDef[] {
    return UPGRADES.filter((u) => !this.upSet.has(u.id) && this.isUnlocked(u)).sort((a, b) => a.cost - b.cost);
  }
  lockedUpgrades(): UpgradeDef[] {
    const out: UpgradeDef[] = [];
    const seenB = new Set<number>();
    const locked = UPGRADES.filter((u) => !this.upSet.has(u.id) && !this.isUnlocked(u)).sort((a, b) => a.cost - b.cost);
    for (const u of locked) {
      if (u.kind === "bld") {
        if (seenB.has(u.b!) || this.state.owned[u.b!] <= 0) continue;
        seenB.add(u.b!);
      }
      out.push(u);
      if (out.length >= 8) break;
    }
    return out;
  }
  buyUpgrade(id: string, quiet = false): boolean {
    const u = UPGRADE_MAP.get(id);
    const s = this.state;
    if (!u || this.upSet.has(id) || !this.isUnlocked(u) || s.gears < u.cost) {
      if (!quiet) audio.error();
      return false;
    }
    s.gears -= u.cost;
    s.upgrades.push(id);
    this.upSet.add(id);
    this.compute();
    this.addXp(10);
    if (!quiet) {
      audio.upgrade();
      this.toast(`${pick([u.ru, u.en])}`, u.icon, "good", 2200);
      this.checkAchievements();
      this.emit();
    }
    return true;
  }
  buyAllUpgrades() {
    let n = 0;
    for (const u of this.availableUpgrades()) {
      if (this.buyUpgrade(u.id, true)) n++;
    }
    if (n > 0) {
      audio.upgrade();
      this.toast(L(`Куплено улучшений: ${n}`, `Upgrades bought: ${n}`), "🔬", "good", 2500);
      this.checkAchievements();
    } else audio.error();
    this.emit();
  }

  /* —— бафы —— */
  activate(k: BuffKey, sec: number, extend = false) {
    const now = Date.now();
    const cur = this.state.buffs[k] ?? 0;
    this.state.buffs[k] = (extend ? Math.max(now, cur) : now) + sec * 1000;
  }

  /* —— золотая шестерня —— */
  scheduleGolden() {
    this.state.nextGoldenAt = Date.now() + (60000 + Math.random() * 90000) * this.d.goldenInterval;
  }
  spawnGolden(now: number) {
    const life = this.d.goldenLifeMs;
    this.golden = { id: ++this.goldenId, x: 8 + Math.random() * 80, y: 16 + Math.random() * 60, until: now + life, life };
    audio.goldenSpawn();
  }
  clickGolden() {
    const g = this.golden;
    if (!g) return;
    this.golden = null;
    const s = this.state;
    s.goldenClicked++;
    this.scheduleGolden();
    const r = Math.random();
    const base = this.d.baseCps;
    audio.golden();
    if (r < 0.35) {
      const gain = Math.max(25, Math.min(s.gears * 0.15, base * 900) + base * 13);
      this.addGears(gain);
      this.toast(L(`Везение! +${fmt(gain)} ⚙️`, `Lucky! +${fmt(gain)} ⚙️`), "🍀", "gold", 4200);
    } else if (r < 0.6) {
      this.activate("frenzy", 30, true);
      this.toast(L("Ускорение! Производство ×7 на 30с", "Frenzy! Production ×7 for 30s"), "🔥", "gold", 4200);
    } else if (r < 0.75) {
      this.activate("clickstorm", 15, true);
      this.toast(L("Клик-шторм! Клик ×50 на 15с", "Click storm! Click ×50 for 15s"), "⚡", "gold", 4200);
    } else if (r < 0.85) {
      this.activate("rush", 60, true);
      this.toast(L("Час пик! Производство ×5 на 60с", "Rush hour! Production ×5 for 60s"), "🚨", "gold", 4200);
    } else if (r < 0.93) {
      s.crates++;
      this.toast(L("Золотая шестерня принесла контейнер!", "The golden gear delivered a crate!"), "📦", "gold", 4200);
    } else {
      const n = 1 + Math.floor(Math.random() * 3);
      s.bolts += n;
      this.toast(L(`Золотые болты: +${n}`, `Golden bolts: +${n}`), "🔩", "gold", 4200);
    }
    this.compute();
    this.addXp(25);
    this.checkAchievements();
    this.emit();
  }

  /* —— контейнеры —— */
  private rollCrate(): CrateReward {
    const s = this.state;
    const base = this.d.baseCps;
    const r = Math.random();
    if (r < 0.42) {
      const sec = 300 + Math.random() * 1200;
      const g = Math.max(sec * 0.25, base * sec);
      this.addGears(g, false);
      return { icon: "⚙️", rarity: sec > 1000 ? "rare" : "common", title: ["Шестерёнки", "Gears"], sub: [`+${fmt(g)} шестерёнок`, `+${fmt(g)} gears`] };
    }
    if (r < 0.62) {
      const n = 1 + Math.floor(Math.random() * 3);
      s.bolts += n;
      return { icon: "🔩", rarity: n >= 3 ? "rare" : "common", title: ["Золотые болты", "Golden Bolts"], sub: [`+${n} болт(ов)`, `+${n} bolt(s)`] };
    }
    if (r < 0.78) {
      let hi = 0;
      s.owned.forEach((n, i) => { if (n > 0) hi = i; });
      const top = Math.min(BUILDINGS.length - 1, hi + 1);
      const idx = Math.floor(Math.sqrt(Math.random()) * (top + 1));
      const k = 1 + Math.floor(Math.random() * 5);
      s.owned[idx] += k;
      this.compute();
      const b = BUILDINGS[idx];
      return { icon: b.icon, rarity: "rare", title: ["Бесплатное оборудование", "Free Equipment"], sub: [`${b.ru} ×${k}`, `${b.en} ×${k}`] };
    }
    if (r < 0.9) {
      const keys: BuffKey[] = ["turbo", "power", "autoclick"];
      const k = keys[Math.floor(Math.random() * keys.length)];
      const sec = k === "autoclick" ? 60 : 180;
      this.activate(k, sec, true);
      const b = BUFFS[k];
      return { icon: b.icon, rarity: "rare", title: ["Усилитель", "Booster"], sub: [`${b.ru} на ${sec}с`, `${b.en} for ${sec}s`] };
    }
    if (r < 0.96) {
      const xp = Math.floor(150 + Math.random() * 300);
      this.addXp(xp);
      return { icon: "🎓", rarity: "common", title: ["Опыт компании", "Company XP"], sub: [`+${xp} XP`, `+${xp} XP`] };
    }
    if (r < 0.99) {
      const pool: { kind: "skin" | "theme"; id: string; ru: string; en: string }[] = [];
      SKINS.forEach((x) => { if (!s.skins.includes(x.id)) pool.push({ kind: "skin", id: x.id, ru: x.ru, en: x.en }); });
      THEMES.forEach((x) => { if (!s.themes.includes(x.id)) pool.push({ kind: "theme", id: x.id, ru: x.ru, en: x.en }); });
      if (pool.length) {
        const c = pool[Math.floor(Math.random() * pool.length)];
        if (c.kind === "skin") s.skins.push(c.id); else s.themes.push(c.id);
        return {
          icon: c.kind === "skin" ? "🎨" : "🌆", rarity: "epic",
          title: [c.kind === "skin" ? "Новый скин машины" : "Новая тема цеха", c.kind === "skin" ? "New Machine Skin" : "New Factory Theme"],
          sub: [c.ru, c.en],
        };
      }
      s.bolts += 5;
      return { icon: "🔩", rarity: "epic", title: ["Золотые болты", "Golden Bolts"], sub: ["+5 болтов", "+5 bolts"] };
    }
    const g = Math.max(7200, base * 7200);
    this.addGears(g, false);
    s.bolts += 10;
    return { icon: "💎", rarity: "legend", title: ["ДЖЕКПОТ!", "JACKPOT!"], sub: [`+${fmt(g)} ⚙️ и 10 🔩`, `+${fmt(g)} ⚙️ and 10 🔩`] };
  }
  openCrate() {
    const s = this.state;
    if (s.crates < 1 || this.crateResult) {
      audio.error();
      return;
    }
    s.crates--;
    s.cratesOpened++;
    this.crateResult = this.rollCrate();
    this.compute();
    this.addXp(20);
    audio.crateShake();
    this.checkAchievements();
    this.emit();
  }
  closeCrate() {
    this.crateResult = null;
    this.emit();
  }

  buyBolt(id: string) {
    const item = BOLT_ITEMS.find((x) => x.id === id);
    const s = this.state;
    if (!item || s.bolts < item.cost) {
      audio.error();
      return;
    }
    s.bolts -= item.cost;
    if (item.kind === "buff" && item.key) {
      this.activate(item.key, item.dur ?? 60, true);
      this.toast(L(`${item.ru} активирован`, `${item.en} activated`), item.icon, "good");
    } else if (item.kind === "skip") {
      const g = Math.max(1000, this.d.baseCps * 3600 * (item.hours ?? 1));
      this.addGears(g);
      this.toast(L(`Перемотка: +${fmt(g)} ⚙️`, `Time skip: +${fmt(g)} ⚙️`), item.icon, "good");
    } else {
      s.crates++;
      this.toast(L("Контейнер добавлен на склад", "Crate added to storage"), "📦", "good");
    }
    audio.claim();
    this.compute();
    this.emit();
  }

  /* —— уровень —— */
  levelInfo() {
    const lv = this.d.level;
    const base = xpForLevel(lv);
    const next = xpForLevel(lv + 1);
    const into = Math.max(0, this.state.xp - base);
    const need = Math.max(1, next - base);
    return { level: lv, into, need, pct: lv >= BIG_LEVEL_CAP ? 1 : Math.min(1, into / need) };
  }

  /* —— достижения —— */
  checkAchievements() {
    const s = this.state;
    const ctx = { s, cps: this.d.cps, level: this.d.level };
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (this.achSet.has(a.id)) continue;
      if (a.prog(ctx) >= a.goal) {
        this.achSet.add(a.id);
        s.achievements.push(a.id);
        const parts = this.grant(a.reward);
        this.toast(`${pick([a.ru, a.en])} · ${parts.join(" ")}`, a.icon, "gold", 5000);
        audio.achievement();
        changed = true;
      }
    }
    if (changed) this.compute();
  }

  /* —— ежедневное —— */
  ensureDaily() {
    const s = this.state;
    const today = dateKey();
    if (s.daily.date === today) return;
    s.daily = {
      ...s.daily,
      date: today, claimed: false, buy: 0, earn: 0, click: 0, claimedQuests: [], bonusClaimed: false,
      targets: { buy: 10, earn: Math.max(5000, Math.ceil(this.d.baseCps * 600 + this.d.clickPower * 200)), click: 150 },
    };
  }
  dailyInfo() {
    const d = this.state.daily;
    const today = dateKey();
    const yesterday = dateKey(Date.now() - 864e5);
    const claimedToday = d.lastClaim === today;
    const continuing = d.lastClaim === yesterday;
    const nextStreak = claimedToday ? d.streak : continuing ? d.streak + 1 : 1;
    return { claimedToday, nextStreak, dayIdx: (nextStreak - 1) % 7, shown: claimedToday || continuing ? d.streak : 0 };
  }
  claimDaily() {
    this.ensureDaily();
    const info = this.dailyInfo();
    if (info.claimedToday) return;
    const d = this.state.daily;
    d.streak = info.nextStreak;
    d.lastClaim = dateKey();
    d.claimed = true;
    const parts = this.grant(DAILY_REWARDS[info.dayIdx]);
    this.toast(L(`Ежедневная награда (день ${info.dayIdx + 1}): `, `Daily reward (day ${info.dayIdx + 1}): `) + parts.join("  "), "🎁", "gold", 5000);
    audio.claim();
    this.compute();
    this.checkAchievements();
    this.emit();
  }
  quests(): QuestInfo[] {
    const d = this.state.daily;
    return QUEST_DEFS.map((q) => {
      const key = q.id as "buy" | "earn" | "click";
      const target = d.targets[key];
      const cur = Math.min(target, d[key]);
      return { id: q.id, icon: q.icon, reward: q.reward, target, cur, done: cur >= target, claimed: d.claimedQuests.includes(q.id) };
    });
  }
  claimQuest(id: string) {
    const q = this.quests().find((x) => x.id === id);
    if (!q || !q.done || q.claimed) return;
    this.state.daily.claimedQuests.push(id);
    this.state.questsCompleted++;
    const parts = this.grant(q.reward);
    this.toast(L("Задание выполнено! ", "Task complete! ") + parts.join("  "), "✅", "good");
    audio.claim();
    this.compute();
    this.checkAchievements();
    this.emit();
  }
  questBonusReady(): boolean {
    const d = this.state.daily;
    return !d.bonusClaimed && QUEST_DEFS.every((q) => d.claimedQuests.includes(q.id));
  }
  claimQuestBonus() {
    if (!this.questBonusReady()) return;
    this.state.daily.bonusClaimed = true;
    const parts = this.grant(QUEST_BONUS);
    this.toast(L("Бонус за все задания! ", "All-tasks bonus! ") + parts.join("  "), "🏆", "gold", 5000);
    audio.achievement();
    this.compute();
    this.emit();
  }

  /* —— реорганизация (престиж) —— */
  patentGain(): number {
    return Math.floor(Math.cbrt(this.state.runEarned / 1e9));
  }
  nextPatentAt(): number {
    const g = this.patentGain() + 1;
    return g * g * g * 1e9;
  }
  prestige(): boolean {
    const gain = this.patentGain();
    if (gain < 1) {
      audio.error();
      return false;
    }
    const s = this.state;
    s.patents += gain;
    s.patentsTotal += gain;
    s.rebirths++;
    s.owned = BUILDINGS.map(() => 0);
    s.upgrades = [];
    this.upSet = new Set();
    s.buffs = {};
    s.runEarned = 0;
    s.gears = 0;
    this.heat = 0;
    this.golden = null;
    this.compute();
    s.gears = this.d.startGears;
    this.scheduleGolden();
    audio.prestige();
    this.toast(L(`Реорганизация! +${gain} патентов`, `Reorganization! +${gain} patents`), "♻️", "gold", 6000);
    this.addXp(200);
    this.checkAchievements();
    this.save();
    this.emit();
    return true;
  }
  buyPerk(id: string) {
    const p = PERK_MAP.get(id);
    const s = this.state;
    if (!p || s.perks.includes(id) || s.patents < p.cost) {
      audio.error();
      return;
    }
    s.patents -= p.cost;
    s.perks.push(id);
    this.compute();
    audio.upgrade();
    this.toast(pick([p.ru, p.en]), p.icon, "good", 2500);
    this.emit();
  }

  /* —— косметика —— */
  buyOrEquip(kind: "skin" | "theme", id: string) {
    const s = this.state;
    const def = kind === "skin" ? SKIN_MAP.get(id) : THEMES.find((t) => t.id === id);
    if (!def) return;
    const list = kind === "skin" ? s.skins : s.themes;
    if (!list.includes(id)) {
      const have = def.cur === "gears" ? s.gears : s.bolts;
      if (have < def.cost) {
        audio.error();
        return;
      }
      if (def.cur === "gears") s.gears -= def.cost; else s.bolts -= def.cost;
      list.push(id);
      audio.upgrade();
    } else audio.claim();
    if (kind === "skin") s.skin = id; else s.theme = id;
    this.emit();
  }

  /* —— настройки —— */
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
    const st = this.state.settings;
    st[k] = v;
    if (k === "lang") env.lang = v as Settings["lang"];
    if (k === "notation") env.notation = v as Settings["notation"];
    if (k === "sfx") audio.setSfxVolume(v as number);
    if (k === "music") {
      if (v) audio.startMusic(); else audio.stopMusic();
    }
    this.emit();
  }
  setName(n: string) {
    this.state.name = n.slice(0, 24) || "Моя Фабрика";
    this.emit();
  }

  /* —— рейтинг —— */
  ranking() {
    const s = this.state;
    const hours = Math.max(0, (Date.now() - s.startedAt) / 3.6e6);
    const list = RIVALS.map((r) => ({ name: r.name, score: r.s0 * Math.pow(1 + hours, r.p), you: false }));
    list.push({ name: s.name, score: s.totalEarned, you: true });
    list.sort((a, b) => b.score - a.score);
    return list.map((x, i) => ({ ...x, rank: i + 1 }));
  }

  stage() {
    return stageOf(this.state.totalEarned);
  }

  badges(): Record<string, number> {
    const s = this.state;
    const info = this.dailyInfo();
    const q = this.quests();
    const tasks = (info.claimedToday ? 0 : 1) + q.filter((x) => x.done && !x.claimed).length + (this.questBonusReady() ? 1 : 0);
    const upgrades = this.availableUpgrades().filter((u) => u.cost <= s.gears).length;
    return { upgrades, tasks, storage: s.crates, reorg: this.patentGain() >= 1 ? 1 : 0 };
  }

  /* —— офлайн —— */
  applyOffline(seconds: number) {
    this.compute();
    const cap = this.d.offlineH * 3600;
    const eff = Math.min(seconds, cap);
    const gain = this.d.baseCps * eff;
    if (gain > 0) {
      this.addGears(gain, false);
      if (seconds >= 60) this.offline = { seconds, gain, capped: seconds > cap };
    }
    this.emit();
  }
  dismissOffline() {
    this.offline = null;
    this.emit();
  }

  /* —— главный цикл —— */
  tick = () => {
    const now = Date.now();
    let dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (dt > 20) {
      this.applyOffline(dt);
      dt = 0;
    }
    dt = Math.min(dt, 5);
    const s = this.state;
    s.playTime += dt;
    this.ensureDaily();
    this.compute(now);
    const d = this.d;

    // истёкшие бафы
    (Object.keys(s.buffs) as BuffKey[]).forEach((k) => {
      if ((s.buffs[k] ?? 0) <= now) {
        delete s.buffs[k];
        if (k === "overdrive") this.heat = 0;
      }
    });

    if (d.cps > 0 && dt > 0) this.addGears(d.cps * dt);
    if (d.autoRate > 0 && dt > 0) {
      this.autoAcc += d.autoRate * dt;
      const n = Math.floor(this.autoAcc);
      if (n >= 1) {
        this.autoAcc -= n;
        this.addGears(d.clickPower * n);
      }
    }

    // разгон
    const odUntil = s.buffs.overdrive ?? 0;
    if (odUntil > now) this.heat = Math.max(0, Math.min(100, ((odUntil - now) / d.odDurMs) * 100));
    else this.heat = Math.max(0, this.heat - 14 * dt);

    // золотая шестерня
    if (this.golden) {
      if (now > this.golden.until) {
        this.golden = null;
        this.scheduleGolden();
      }
    } else if (now >= s.nextGoldenAt) {
      this.spawnGolden(now);
    }

    if (now - this.lastAch > 500) {
      this.lastAch = now;
      this.checkAchievements();
    }
    if (this.toasts.length && this.toasts.some((t) => t.until <= now)) this.toasts = this.toasts.filter((t) => t.until > now);
    if (now - this.lastSave > SAVE_EVERY) {
      this.lastSave = now;
      this.save();
    }
    // UI не нуждается в обновлении на каждом 100-мс игровом тике.
    // Действия игрока по-прежнему вызывают emit() немедленно.
    if (now - this.lastUiEmit >= 250) {
      this.lastUiEmit = now;
      this.emit();
    }
  };
}

export const game = new Game();

export function useGame(): Game {
  useSyncExternalStore(game.subscribe, game.getVersion, game.getVersion);
  return game;
}
