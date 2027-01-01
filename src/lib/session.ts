/**
 * Demo sign-in: a name and company kept in a cookie. It is NOT authentication,
 * anyone can set it. Replace with Supabase Auth before holding real data.
 */
import { useMemo, useSyncExternalStore } from "react";
import { SESSION_COOKIE } from "./session-cookie";

export interface Session {
  name: string;
  company: string;
}

export function sessionCookie(session: Session): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(JSON.stringify(session))}; path=/; SameSite=Lax`;
}

export function parseSession(cookies: string): Session | null {
  const value = cookies.split("; ").find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!value) return null;
  try {
    const { name, company } = JSON.parse(decodeURIComponent(value.slice(SESSION_COOKIE.length + 1)));
    return typeof name === "string" && typeof company === "string" ? { name, company } : null;
  } catch {
    return null;
  }
}

// Sign-in and sign-out reload the page, so there is nothing to subscribe to.
const subscribe = () => () => {};

export function useSession(): Session | null {
  const cookies = useSyncExternalStore(subscribe, () => document.cookie, () => "");
  return useMemo(() => parseSession(cookies), [cookies]);
}

export function signIn(session: Session) {
  document.cookie = sessionCookie(session);
}

export function signOut() {
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
}
