import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { SESSION_COOKIE } from "./lib/session-cookie";

const intl = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // Sends visitors without the demo session to the log-in page first.
  const [, locale, page] = request.nextUrl.pathname.split("/");
  const known = (routing.locales as readonly string[]).includes(locale);
  if (known && page !== "login" && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }
  return intl(request);
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
