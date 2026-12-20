import type { Lang, Notation } from "./lang";

export type BuffKey = "frenzy" | "rush" | "clickstorm" | "overdrive" | "turbo" | "power" | "autoclick";
export type BuyMode = "1" | "10" | "100" | "max";

export interface DailyState {
  date: string;
  claimed: boolean;
  streak: number;
  lastClaim: string;
  buy: number;
  earn: number;
  click: number;
  claimedQuests: string[];
  targets: { buy: number; earn: number; click: number };
  bonusClaimed: boolean;
}

export interface Settings {
  lang: Lang;
  sfx: number;
  music: boolean;
  particles: boolean;
  notation: Notation;
  buyMode: BuyMode;
}

export interface GameState {
  v: number;
  name: string;
  gears: number;
  runEarned: number;
  totalEarned: number;
  totalClicks: number;
  critClicks: number;
  owned: number[];
  upgrades: string[];
  buildingsBought: number;
  patents: number;
  patentsTotal: number;
  rebirths: number;
  perks: string[];
  bolts: number;
  crates: number;
  cratesOpened: number;
  xp: number;
  achievements: string[];
  goldenClicked: number;
  overdrives: number;
  questsCompleted: number;
  maxClickGain: number;
  skin: string;
  skins: string[];
  theme: string;
  themes: string[];
  buffs: Partial<Record<BuffKey, number>>;
  nextGoldenAt: number;
  daily: DailyState;
  settings: Settings;
  startedAt: number;
  savedAt: number;
  playTime: number;
}

export interface Reward {
  gears?: number;
  gearsSec?: number;
  bolts?: number;
  crates?: number;
  xp?: number;
}

export interface GoldenGear {
  id: number;
  x: number;
  y: number;
  until: number;
  life: number;
}

export interface Toast {
  id: number;
  icon: string;
  text: string;
  kind: "info" | "good" | "gold" | "bad";
  until: number;
}

export interface CrateReward {
  icon: string;
  rarity: "common" | "rare" | "epic" | "legend";
  title: [string, string];
  sub: [string, string];
}

export interface OfflineReport {
  seconds: number;
  gain: number;
  capped: boolean;
}
