import { env } from "./lang";

const SUF_RU = ["", " тыс", " млн", " млрд", " трлн", " квдрлн", " квнтлн", " скстлн", " сптлн", " октлн", " нонлн", " децлн"];
const SUF_EN = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

function group(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

function trimZeros(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/** Форматирование больших чисел: 1 234 567 → 1.235 млн */
export function fmt(n: number, dec = 2): string {
  if (!Number.isFinite(n)) return "∞";
  if (n < 0) return "-" + fmt(-n, dec);
  if (n < 1000) {
    if (dec <= 0) return String(Math.floor(n));
    if (n < 10) return trimZeros(n.toFixed(Math.min(dec, 2)));
    return trimZeros(n.toFixed(Math.min(dec, 1)));
  }
  if (n < 1e6 && !(env.notation === "sci" && n >= 1e6)) {
    if (dec > 0 && n < 1e4) {
      const r = Math.round(n * 10) / 10;
      const whole = Math.floor(r);
      const frac = Math.round((r - whole) * 10);
      return group(String(whole)) + (frac > 0 ? "." + frac : "");
    }
    return group(String(Math.floor(n)));
  }
  if (env.notation === "sci") {
    return n.toExponential(2).replace("e+", "e");
  }
  let idx = Math.floor(Math.log10(n) / 3);
  if (idx >= SUF_RU.length) return n.toExponential(2).replace("e+", "e");
  let m = n / Math.pow(1000, idx);
  let str = m < 10 ? m.toFixed(3) : m < 100 ? m.toFixed(2) : m.toFixed(1);
  if (parseFloat(str) >= 1000 && idx + 1 < SUF_RU.length) {
    idx += 1;
    m = n / Math.pow(1000, idx);
    str = m.toFixed(3);
  }
  const suf = env.lang === "ru" ? SUF_RU[idx] : SUF_EN[idx];
  return trimZeros(str) + (env.lang === "ru" ? suf : " " + suf).replace(/^ $/, "");
}

export function fmtRate(n: number): string {
  return fmt(n, 1);
}

export function fmtPct(x: number, dec = 0): string {
  return (x * 100).toFixed(dec).replace(/\.0+$/, "") + "%";
}

export function fmtTime(sec: number): string {
  sec = Math.max(0, Math.floor(sec));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const ru = env.lang === "ru";
  if (d > 0) return `${d}${ru ? "д" : "d"} ${h}${ru ? "ч" : "h"}`;
  if (h > 0) return `${h}${ru ? "ч" : "h"} ${m}${ru ? "м" : "m"}`;
  if (m > 0) return `${m}${ru ? "м" : "m"} ${s}${ru ? "с" : "s"}`;
  return `${s}${ru ? "с" : "s"}`;
}

export function fmtClock(sec: number): string {
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
