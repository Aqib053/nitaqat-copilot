import type { DocumentType, Employee } from "../nitaqat/nitaqatCalculator";

export const DOCUMENT_TYPES: readonly DocumentType[] = ["iqama", "workPermit", "passport", "contract"];
export const WINDOWS = ["expired", "d30", "d60", "d90"] as const;
export type Window = (typeof WINDOWS)[number];

export interface Due {
  id: string;
  isSaudi: boolean;
  type: DocumentType;
  date: string;
  /** Negative once expired. */
  days: number;
  window: Window;
}

/** The alert window for a number of days left, or null if further off than 90. */
export function windowOf(days: number): Window | null {
  if (days < 0) return "expired";
  if (days <= 30) return "d30";
  if (days <= 60) return "d60";
  return days <= 90 ? "d90" : null;
}

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** Documents expired or expiring within 90 days, for people still employed. */
export function dueDocuments(employees: Employee[], asOf: string): Due[] {
  const due: Due[] = [];
  for (const { id, isSaudi, endDate, expiry } of employees) {
    if (!expiry || (endDate && endDate <= asOf)) continue;
    for (const type of DOCUMENT_TYPES) {
      const date = expiry[type];
      if (!date) continue;
      const days = day(date) - day(asOf);
      const window = windowOf(days);
      if (window) due.push({ id, isSaudi, type, date, days, window });
    }
  }
  return due.sort((a, b) => a.days - b.days || a.id.localeCompare(b.id));
}

export function countByWindow(due: Due[]): Record<Window, number> {
  const counts = { expired: 0, d30: 0, d60: 0, d90: 0 };
  for (const { window } of due) counts[window]++;
  return counts;
}
