import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Browser client. `createBrowserClient` returns the same instance on every call. */
export const supabase = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
