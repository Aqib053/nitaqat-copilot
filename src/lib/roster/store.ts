import { useSyncExternalStore } from "react";
import type { Employee } from "../nitaqat/nitaqatCalculator";
import { supabase } from "../supabase/client";

export interface Roster {
  fileName: string;
  employees: Employee[];
  /** Today in Riyadh. */
  asOf: string;
}

// Kept in memory only: employee data is not left behind on the computer.
// undefined until the first load finishes, null while the demo company is in use.
let current: Roster | null | undefined;
let failed = false;
let loading = false;
const listeners = new Set<() => void>();

function set(roster: Roster | null, loadFailed = false) {
  current = roster;
  failed = loadFailed;
  listeners.forEach((listener) => listener());
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());

/** Row-level security limits this to the signed-in user's company. */
async function load() {
  // Earlier versions kept the roster in the browser. Clear it.
  localStorage.removeItem("roster");
  try {
    const { data, error } = await supabase().from("rosters").select("file_name, employees").limit(1).maybeSingle();
    if (error) return set(null, true);
    set(data ? { fileName: data.file_name, employees: data.employees, asOf: today() } : null);
  } catch {
    set(null, true);
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Sign-in and sign-out reload the page, so one load per page is enough.
  if (!loading) {
    loading = true;
    void load();
  }
  return () => {
    listeners.delete(onChange);
  };
}

const useCurrent = () => useSyncExternalStore(subscribe, () => current, () => undefined);

/** The uploaded roster, or null while the demo company is in use. */
export const useRoster = () => useCurrent() ?? null;

/** Whether the first load has finished, and whether it failed. */
export function useRosterStatus() {
  const roster = useCurrent();
  return { loading: roster === undefined, failed };
}

/** The user's company, created from their sign-up details the first time. */
async function organizationId(): Promise<string | null> {
  const { data: auth } = await supabase().auth.getSession();
  const user = auth.session?.user;
  if (!user) return null;

  const { data, error } = await supabase()
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (error) return null;
  if (data) return data.organization_id;

  const name = String(user.user_metadata.company || user.email);
  const created = await supabase().rpc("create_organization", { name_en: name, name_ar: name });
  return created.error ? null : created.data;
}

/** False if it could not be saved. */
export async function saveRoster(fileName: string, employees: Employee[]): Promise<boolean> {
  try {
    const organization_id = await organizationId();
    if (!organization_id) return false;
    const { error } = await supabase()
      .from("rosters")
      .upsert({ organization_id, file_name: fileName.slice(0, 255), employees, updated_at: new Date().toISOString() });
    if (error) return false;
    set({ fileName, employees, asOf: today() });
    return true;
  } catch {
    return false;
  }
}

/** False if it could not be removed. */
export async function removeRoster(): Promise<boolean> {
  try {
    const organization_id = await organizationId();
    if (!organization_id) return false;
    const { error } = await supabase().from("rosters").delete().eq("organization_id", organization_id);
    if (error) return false;
    set(null);
    return true;
  } catch {
    return false;
  }
}
