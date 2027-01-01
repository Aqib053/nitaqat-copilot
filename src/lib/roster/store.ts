import { useSyncExternalStore } from "react";
import type { Employee } from "@/lib/nitaqat/nitaqatCalculator";

const KEY = "roster";
const CHANGED = "roster-changed";

export interface Roster {
  fileName: string;
  employees: Employee[];
  /** Today in Riyadh. */
  asOf: string;
}

let lastRaw: string | null = null;
let last: Roster | null = null;

/** Cached on the stored text, so React sees the same object until it changes. */
function read(): Roster | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== lastRaw) {
      lastRaw = raw;
      const saved = raw ? JSON.parse(raw) : null;
      const asOf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
      last = Array.isArray(saved?.employees) ? { fileName: String(saved.fileName), employees: saved.employees, asOf } : null;
    }
    return last;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The uploaded roster, or null while the demo company is in use. */
export const useRoster = () => useSyncExternalStore(subscribe, read, () => null);

/** False if the browser refuses to store it (blocked or full). */
export function saveRoster(fileName: string, employees: Employee[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ fileName, employees }));
    window.dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    return false;
  }
}

export function removeRoster() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CHANGED));
}
