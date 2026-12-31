"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo, Wordmark } from "@/components/logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from "@/i18n/navigation";
import { Controls, controlClass } from "./controls";

const ALERTS = ["a1", "a2", "a3"] as const;
const PLANNED = ["roster", "professions", "calendar", "copilot"] as const;
const tab = "flex h-12 shrink-0 items-center gap-1.5 border-b-4 px-4 text-sm whitespace-nowrap";

/** Notice strip, masthead and service bar, as on a government portal. */
export function SiteHeader() {
  const t = useTranslations("topbar");
  const nav = useTranslations("nav");
  const notice = useTranslations("landing")("notice");

  return (
    <header>
      <p className="bg-[#072f20] px-4 py-1.5 text-center text-xs text-emerald-100">{notice}</p>

      <div className="border-b bg-card">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
          <Link href="/" aria-label={nav("home")} className="flex shrink-0 items-center gap-3">
            <Logo className="size-10" />
            <Wordmark className="max-sm:hidden" />
          </Link>

          <div className="flex min-w-0 items-center gap-2">
            <Controls />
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
            <div className="border-s ps-3 leading-tight max-lg:hidden">
              <p className="text-sm font-semibold">{t("company")}</p>
              <p className="text-xs text-muted-foreground">{t("role")}</p>
            </div>
          </div>
        </div>
      </div>

      <nav aria-label={nav("menu")} className="bg-[#0a4d33] text-white">
        <div className="mx-auto flex max-w-7xl overflow-x-auto px-0 md:px-4">
          <Link href="/" className={`${tab} border-transparent hover:bg-white/10`}>
            {nav("home")}
          </Link>
          <Link href="/simulator" aria-current="page" className={`${tab} border-[#c2a14d] bg-white/10 font-semibold`}>
            {nav("simulator")}
          </Link>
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
