/** Auth rules with no Supabase or browser imports, so they can be tested alone. */

/** Pages a signed-out visitor may open. */
export const PUBLIC_PAGES: readonly string[] = ["login", "reset"];

/** The locale to log in under if this path needs a signed-in user, else null. */
export function needsLogin(pathname: string, locales: readonly string[]): string | null {
  const [, locale, page] = pathname.split("/");
  return locales.includes(locale) && !PUBLIC_PAGES.includes(page) ? locale : null;
}

const ERRORS = {
  invalid_credentials: "errorCredentials",
  user_already_exists: "errorExists",
  weak_password: "errorWeak",
  same_password: "errorSame",
  email_not_confirmed: "errorUnconfirmed",
  over_email_send_rate_limit: "errorRateLimit",
  over_request_rate_limit: "errorRateLimit",
} as const;

/** Message key for a Supabase auth error code. */
export function errorKey(code: string | undefined) {
  return ERRORS[code as keyof typeof ERRORS] ?? "errorGeneric";
}

export interface Profile {
  name: string;
  company: string;
}

/** Name and company are typed by the user at sign-up: fine to show, never to authorise with. */
export function profileOf(user: { email?: string; user_metadata?: Record<string, unknown> }): Profile {
  const text = (value: unknown) => (typeof value === "string" && value ? value : (user.email ?? ""));
  return { name: text(user.user_metadata?.name), company: text(user.user_metadata?.company) };
}
