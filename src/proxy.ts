import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { needsLogin } from "./lib/auth/auth";
import { configured, SUPABASE_KEY, SUPABASE_URL } from "./lib/supabase/config";

const intl = createMiddleware(routing);

/** Refreshes the Supabase session and sends signed-out visitors to the log-in page. */
export default async function proxy(request: NextRequest) {
  let signedIn = false;
  let cookies: { name: string; value: string; options: object }[] = [];
  let headers: Record<string, string> = {};

  // Without the environment variables nobody can be signed in, so pages stay closed.
  if (configured) {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(toSet, cacheHeaders) {
          // On the request too, so this render sees the refreshed session.
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookies = toSet;
          headers = cacheHeaders;
        },
      },
    });
    // getClaims verifies the token; getSession would trust the cookie as sent.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }

  const locale = needsLogin(request.nextUrl.pathname, routing.locales);
  const response =
    locale && !signedIn ? NextResponse.redirect(new URL(`/${locale}/login`, request.url)) : intl(request);

  cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
  return response;
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
