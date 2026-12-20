import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { audio } from "../game/audio";
import { fmt, fmtTime } from "../game/format";
import { L, pick } from "../game/lang";
import { game, useGame } from "../game/store";
import { ui, useUi } from "../game/ui";

function Modal({ children, onClose, z = 80 }: { children: ReactNode; onClose?: () => void; z?: number }) {
  return (
    <div
      className="fade-in fixed inset-0 grid place-items-center bg-black/75 p-3 backdrop-blur-sm"
      style={{ zIndex: z }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="pop-in scroll-thin max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line p-5 shadow-2xl" style={{ background: "linear-gradient(180deg,#1b2231,#0e121a)" }}>
        {children}
      </div>
    </div>
  );
}

const RARITY: Record<string, { c: string; ru: string; en: string }> = {
  common: { c: "#9fb0c4", ru: "ОБЫЧНАЯ НАГРАДА", en: "COMMON REWARD" },
  rare: { c: "#5aa9ff", ru: "РЕДКАЯ НАГРАДА", en: "RARE REWARD" },
  epic: { c: "#c07cff", ru: "ЭПИЧЕСКАЯ НАГРАДА", en: "EPIC REWARD" },
  legend: { c: "#ffc233", ru: "ЛЕГЕНДАРНАЯ НАГРАДА!", en: "LEGENDARY REWARD!" },
};

function CrateModal() {
  const g = useGame();
  const r = g.crateResult;
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (!r) {
      setRevealed(false);
      return;
    }
    const t = window.setTimeout(() => {
      setRevealed(true);
      audio.crateOpen(r.rarity);
    }, 1150);
    return () => window.clearTimeout(t);
  }, [r]);
  if (!r) return null;
  const rar = RARITY[r.rarity];
  return (
    <Modal z={85}>
      <div className="text-center">
        {!revealed ? (
          <>
            <div className="crate-shake text-[120px] leading-none drop-shadow-[0_16px_24px_rgba(0,0,0,.6)]">📦</div>
            <p className="h-display mt-3 animate-pulse text-xl tracking-widest text-mute">{L("ОТКРЫВАЕМ...", "OPENING...")}</p>
          </>
        ) : (
          <>
            <div className="screen-flash" />
            <div className="relative mx-auto grid h-36 w-36 place-items-center">
              <div className="absolute inset-0 rounded-full blur-2xl" style={{ background: rar.c, opacity: 0.5 }} />
              <div className="pop-in relative text-8xl drop-shadow-[0_8px_16px_rgba(0,0,0,.6)]">{r.icon}</div>
            </div>
            <p className="mt-2 text-[11px] font-extrabold tracking-[.25em]" style={{ color: rar.c }}>{pick([rar.ru, rar.en])}</p>
            <h3 className="h-display mt-1 text-3xl font-bold">{pick(r.title)}</h3>
            <p className="mt-1 text-lg font-semibold text-ink/90">{pick(r.sub)}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button className="btn btn-primary flex-1 !py-2.5" onClick={() => game.closeCrate()}>{L("Забрать", "Collect")}</button>
              {g.state.crates > 0 && (
                <button
                  className="btn btn-gold flex-1 !py-2.5"
                  onClick={() => {
                    game.closeCrate();
                    game.openCrate();
                  }}
                >
                  📦 {L("Ещё один", "Another")} ({g.state.crates})
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

function OfflineModal() {
  const g = useGame();
  const o = g.offline;
  if (!o) return null;
  return (
    <Modal z={84} onClose={() => game.dismissOffline()}>
      <div className="text-center">
        <div className="text-6xl">🌙</div>
        <h3 className="h-display mt-2 text-2xl font-bold">{L("С ВОЗВРАЩЕНИЕМ, ДИРЕКТОР!", "WELCOME BACK, DIRECTOR!")}</h3>
        <p className="mt-2 text-sm text-mute">
          {L(`Тебя не было ${fmtTime(o.seconds)}. Цех не спал и произвёл:`, `You were away for ${fmtTime(o.seconds)}. The plant never slept and produced:`)}
        </p>
        <p className="h-display grad-text my-3 text-4xl font-bold">+{fmt(o.gain)} ⚙️</p>
        {o.capped && <p className="mb-3 text-xs text-mute">⏱ {L(`Лимит офлайн-дохода: ${g.d.offlineH} ч. Улучшай его в дереве патентов.`, `Offline cap: ${g.d.offlineH} h. Upgrade it in the patent tree.`)}</p>}
        <button className="btn btn-primary w-full !py-2.5" onClick={() => game.dismissOffline()}>{L("Отлично!", "Great!")}</button>
      </div>
    </Modal>
  );
}

function ConfirmModal() {
  const u = useUi();
  const c = u.confirm;
  if (!c) return null;
  return (
    <Modal z={95} onClose={() => ui.closeAsk()}>
      <h3 className="h-display text-2xl font-bold">{c.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-mute">{c.text}</p>
      <div className="mt-5 flex gap-2">
        <button className="btn flex-1 !py-2.5" onClick={() => ui.closeAsk()}>{L("Отмена", "Cancel")}</button>
        <button
          className={`btn flex-1 !py-2.5 ${c.danger ? "!border-transparent !bg-gradient-to-b !from-[#ff7a7a] !to-[#d62f2f] !text-white" : "btn-gold"}`}
          onClick={() => {
            const fn = c.onOk;
            ui.closeAsk();
            fn();
          }}
        >
          {c.ok}
        </button>
      </div>
    </Modal>
  );
}

function rowView({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-1.5">{children}</div>
    </div>
  );
}

function SettingsModal() {
  const u = useUi();
  const g = useGame();
  const s = g.state;
  const st = s.settings;
  const [name, setName] = useState(s.name);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const open = u.settings;
  useEffect(() => {
    if (open) setName(game.state.name);
  }, [open]);
  if (!open) return null;

  const flash = (m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg(""), 3000);
  };
  const Row = rowView;
  const seg = (on: boolean) => `btn !px-3 !py-1.5 !text-xs ${on ? "btn-primary" : ""}`;

  return (
    <Modal z={90} onClose={() => ui.openSettings(false)}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="h-display text-2xl font-bold">⚙️ {L("НАСТРОЙКИ", "SETTINGS")}</h3>
        <button className="btn !px-3 !py-1.5" onClick={() => ui.openSettings(false)}>✕</button>
      </div>
      <div className="divide-y divide-white/5">
        <div className="py-2">
          <p className="mb-1 text-sm font-semibold">{L("Название компании", "Company name")}</p>
          <input
            className="w-full rounded-xl border border-line bg-black/30 px-3 py-2 text-sm outline-none focus:border-accent"
            value={name}
            maxLength={24}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => game.setName(name.trim())}
          />
        </div>
        <Row label={L("Язык", "Language")}>
          <button className={seg(st.lang === "ru")} onClick={() => game.setSetting("lang", "ru")}>RU</button>
          <button className={seg(st.lang === "en")} onClick={() => game.setSetting("lang", "en")}>EN</button>
        </Row>
        <Row label={`${L("Громкость эффектов", "SFX volume")}: ${Math.round(st.sfx * 100)}%`}>
          <input type="range" min={0} max={100} value={Math.round(st.sfx * 100)} onChange={(e) => { audio.unlock(); game.setSetting("sfx", Number(e.target.value) / 100); }} className="w-32" />
        </Row>
        <Row label={L("Фоновая музыка", "Background music")}>
          <button className={seg(st.music)} onClick={() => { audio.unlock(); game.setSetting("music", true); }}>{L("Вкл", "On")}</button>
          <button className={seg(!st.music)} onClick={() => game.setSetting("music", false)}>{L("Выкл", "Off")}</button>
        </Row>
        <Row label={L("Частицы и искры", "Particles & sparks")}>
          <button className={seg(st.particles)} onClick={() => game.setSetting("particles", true)}>{L("Вкл", "On")}</button>
          <button className={seg(!st.particles)} onClick={() => game.setSetting("particles", false)}>{L("Выкл", "Off")}</button>
        </Row>
        <Row label={L("Формат чисел", "Number format")}>
          <button className={seg(st.notation === "short")} onClick={() => game.setSetting("notation", "short")}>1.2 {L("млн", "M")}</button>
          <button className={seg(st.notation === "sci")} onClick={() => game.setSetting("notation", "sci")}>1.2e6</button>
        </Row>
        <div className="space-y-2 py-3">
          <p className="text-sm font-semibold">💾 {L("Сохранение", "Save data")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn !text-xs"
              onClick={async () => {
                const c = game.exportSave();
                setCode(c);
                try {
                  await navigator.clipboard.writeText(c);
                  flash(L("Код скопирован в буфер обмена", "Code copied to clipboard"));
                } catch {
                  flash(L("Скопируй код вручную из поля ниже", "Copy the code manually from the field below"));
                }
              }}
            >
              📤 {L("Экспорт", "Export")}
            </button>
            <button
              className="btn !text-xs"
              disabled={!code.trim()}
              onClick={() => {
                const ok = game.importSave(code);
                flash(ok ? L("Сохранение загружено!", "Save imported!") : L("Неверный код сохранения", "Invalid save code"));
              }}
            >
              📥 {L("Импорт", "Import")}
            </button>
          </div>
          <textarea
            className="h-20 w-full resize-none rounded-xl border border-line bg-black/30 p-2 font-mono text-[10px] outline-none focus:border-accent"
            placeholder={L("Вставь код сохранения сюда и нажми «Импорт»", "Paste a save code here and press Import")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {msg && <p className="text-xs font-semibold text-accent2">{msg}</p>}
        </div>
        <div className="pt-3">
          <button
            className="btn w-full !border-bad/50 !text-bad"
            onClick={() =>
              ui.ask({
                title: L("Сбросить игру?", "Reset the game?"),
                text: L("Весь прогресс будет удалён безвозвратно: здания, патенты, достижения, скины. Настройки сохранятся.", "All progress will be permanently deleted: buildings, patents, achievements, skins. Settings are kept."),
                ok: L("Сбросить всё", "Reset everything"),
                danger: true,
                onOk: () => {
                  game.hardReset();
                  ui.openSettings(false);
                },
              })
            }
          >
            🗑️ {L("Сбросить игру", "Reset game")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function Modals() {
  return (
    <>
      <SettingsModal />
      <OfflineModal />
      <CrateModal />
      <ConfirmModal />
    </>
  );
}
