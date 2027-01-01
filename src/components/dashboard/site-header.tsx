"use client";

import { Bell, ChevronDown, LogIn, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo, Wordmark } from "@/components/logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link, usePathname } from "@/i18n/navigation";
import { useRoster } from "@/lib/roster/store";
import { Controls, controlClass } from "./controls";

const ALERTS = ["a1", "a2", "a3"] as const;
const PAGES = ["dashboard", "roster", "eosb"] as const;
const PLANNED = ["professions", "calendar", "copilot"] as const;
const tab = "flex h-12 shrink-0 items-center gap-1.5 border-b-4 px-4 text-sm whitespace-nowrap";

/** Notice strip, masthead and service bar, shared by every page. `signedIn` adds alerts and the account menu. */
export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const t = useTranslations("topbar");
  const nav = useTranslations("nav");
  const notice = useTranslations("landing")("notice");
  const login = useTranslations("login");
  const pathname = usePathname();
  const company = useRoster() ? t("yourCompany") : t("company");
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
            {!signedIn && pathname !== "/login" && (
              <Link href="/login" className="flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:opacity-90">
                {login("title")}
              </Link>
            )}
            {signedIn && (
              <>
            <Popover>
              <PopoverTrigger className={`${controlClass} relative`} aria-label={t("alerts")}>
                <Bell className="size-4" />
                <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-red-700 text-xs text-white">
                  {ALERTS.length}
                </span>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 gap-0 rounded-sm p-0">
                <p className="border-b px-3 py-2 font-semibold">{t("alerts")}</p>
                <ul className="divide-y">
                  {ALERTS.map((key) => (
                    <li key={key} className="px-3 py-2 text-sm">{t(key)}</li>
                  ))}
                </ul>
                <p className="border-t px-3 py-2 text-xs text-muted-foreground">{t("demo")}</p>
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger className="group flex shrink-0 items-center gap-3 border-s ps-3 text-start">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                  <UserRound aria-hidden className="size-5" />
                </span>
                {/* Still read out on small screens, where only the icon shows. */}
                <span className="leading-tight max-lg:sr-only">
                  <span className="block text-sm font-semibold">{company}</span>
                  <span className="block text-xs text-muted-foreground">{t("role")}</span>
                </span>
                <ChevronDown aria-hidden className="size-4 transition-transform group-data-popup-open:rotate-180 max-lg:hidden" />
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64 gap-0 rounded-sm p-0">
                <div className="border-b px-3 py-2">
                  <p className="font-semibold">{company}</p>
                  <p className="text-xs text-muted-foreground">{t("role")}</p>
                </div>
                <Link href="/login" className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted">
                  <LogIn aria-hidden className="size-4 rtl:rotate-180" />
                  {login("title")}
                </Link>
              </PopoverContent>
            </Popover>
              </>
            )}
          </div>
        </div>
      </div>

      <nav aria-label={nav("menu")} className="bg-[#0a4d33] text-white">
        <div className="flex overflow-x-auto md:px-2">
          <Link href="/" aria-current={home ? "page" : undefined} className={`${tab} ${home ? "border-[#c2a14d] bg-white/10 font-semibold" : "border-transparent hover:bg-white/10"}`}>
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
            <span key={key} className={`${tab} border-transparent text-white/65`}>
              {nav(key)}
              <span className="text-xs">({nav("soon")})</span>
            </span>
          ))}
        </div>
      </nav>
    </header>
  );
}
