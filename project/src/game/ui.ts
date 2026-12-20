import { useSyncExternalStore } from "react";

export interface ConfirmReq {
  title: string;
  text: string;
  ok: string;
  danger?: boolean;
  onOk: () => void;
}

class Ui {
  settings = false;
  confirm: ConfirmReq | null = null;
  private v = 0;
  private ls = new Set<() => void>();
  sub = (l: () => void) => {
    this.ls.add(l);
    return () => {
      this.ls.delete(l);
    };
  };
  get = () => this.v;
  private emit() {
    this.v++;
    this.ls.forEach((l) => l());
  }
  openSettings(open = true) {
    this.settings = open;
    this.emit();
  }
  ask(r: ConfirmReq) {
    this.confirm = r;
    this.emit();
  }
  closeAsk() {
    this.confirm = null;
    this.emit();
  }
}

export const ui = new Ui();
export function useUi(): Ui {
  useSyncExternalStore(ui.sub, ui.get, ui.get);
  return ui;
}
