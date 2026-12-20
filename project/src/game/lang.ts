export type Lang = "ru" | "en";
export type Notation = "short" | "sci";

/** Глобальное окружение отображения. Store обновляет его при смене настроек. */
export const env: { lang: Lang; notation: Notation } = { lang: "ru", notation: "short" };

/** Выбор строки по текущему языку. */
export const L = (ru: string, en: string): string => (env.lang === "ru" ? ru : en);
export const pick = (pair: readonly [string, string]): string => (env.lang === "ru" ? pair[0] : pair[1]);
