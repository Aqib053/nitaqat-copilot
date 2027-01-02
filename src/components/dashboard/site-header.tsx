"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Logo, Wordmark } from "@/components/logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link, usePathname } from "@/i18n/navigation";
import { PUBLIC_PAGES } from "@/lib/auth/auth";
import { signOut, useProfile } from "@/lib/auth/session";
import { Alerts } from "./alerts";
import { Controls } from "./controls";

const PAGES = ["dashboard", "roster", "eosb", "calendar"] as const;
const PLANNED = ["professions", "copilot"] as const;
// Phones and tablets: tabs wrap onto a second row, so nothing scrolls sideways.
const tab = "flex min-h-12 items-center justify-center gap-1.5 border-b-4 px-1 text-center text-xs max-lg:grow max-lg:basis-[30%] sm:text-sm sm:max-lg:basis-0 lg:shrink-0 lg:px-4 lg:whitespace-nowrap";

/** Notice strip, masthead and service bar. The home page has no service bar; log in has no account menu either. */
export function SiteHeader() {
  const t = useTranslations("topbar");
  const nav = useTranslations("nav");
  const notice = useTranslations("landing")("notice");
  const pathname = usePathname();
  const session = useProfile();
  const locale = useLocale();
  const signedIn = !PUBLIC_PAGES.includes(pathname.slice(1));
  const home = pathname === "/";

  return (
    <header>
      <p className="bg-[#072f20] px-4 py-1.5 text-center text-xs text-emerald-100">{notice}</p>

      <div className="border-b bg-card">
        <div className="flex h-18 items-center justify-between gap-3 px-4 md:px-6">
          <Link href="/" aria-label={nav("home")} className="flex shrink-0 items-center gap-3">
            <Logo className="size-10" />
            <Wordmark className="max-sm:hidden" />
          </Link>

          <div className="flex min-w-0 items-center gap-2">
            <Controls />
            {signedIn && (
              <>
            <Alerts />
            <Popover>
              <PopoverTrigger className="group flex shrink-0 items-center gap-3 border-s ps-3 text-start">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                  <UserRound aria-hidden className="size-5" />
                </span>
                {/* Still read out on small screens, where only the icon shows. */}
                <span className="leading-tight max-lg:sr-only">
                  <span className="block text-sm font-semibold">{session?.company}</span>
                  <span className="block text-xs text-muted-foreground">{session?.name}</span>
                </span>
                <ChevronDown aria-hidden className="size-4 transition-transform group-data-popup-open:rotate-180 max-lg:hidden" />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64 gap-0 rounded-sm p-0">
                <div className="border-b px-3 py-2">
                  <p className="font-semibold">{session?.company}</p>
                  <p className="text-xs text-muted-foreground">{session?.name}</p>
                </div>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                  onClick={() => {
                    signOut();
                    // A full load on purpose: the session cookie changed.
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                    window.location.assign(`/${locale}/login`);
                  }}
                >
                  <LogOut aria-hidden className="size-4 rtl:rotate-180" />
                  {t("logout")}
                </button>
              </PopoverContent>
            </Popover>
              </>
            )}
          </div>
        </div>
      </div>

      {signedIn && !home && (
      <nav aria-label={nav("menu")} className="bg-[#0a4d33] text-white">
        <div className="flex flex-wrap lg:flex-nowrap lg:px-2">
          <Link href="/" className={`${tab} border-transparent hover:bg-white/10`}>
            {nav("home")}
          </Link>
          {PAGES.map((key) => {
            const current = pathname === `/${key}`;
            return (
              <Link
                key={key}
                href={`/${key}`}
                aria-current={current ? "page" : undefined}
                className={`${tab} ${current ? "border-[#c2a14d] bg-white/10 font-semibold" : "border-transparent hover:bg-white/10"}`}
              >
                {nav(key)}
              </Link>
            );
          })}
          {PLANNED.map((key) => (
            <span key={key} className={`${tab} border-transparent text-white/65 max-lg:hidden`}>
              {nav(key)}
              <span className="text-xs">({nav("soon")})</span>
            </span>
          ))}
        </div>
      </nav>
      )}
    </header>
  );
}
