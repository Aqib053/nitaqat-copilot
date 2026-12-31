"use client";

import { Bell, Languages, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { usePathname } from "@/i18n/navigation";
import { MenuButtons } from "./sidebar";
import { toggleTheme } from "./theme";

const ALERTS = ["a1", "a2", "a3"] as const;
const button =
  "flex h-10 items-center gap-2 rounded-full border bg-card px-3 transition-colors hover:bg-muted";

export function Topbar() {
  const t = useTranslations("topbar");
  const other = useLocale() === "ar" ? "en" : "ar";
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-background/85 px-4 py-3 backdrop-blur md:px-6">
      <MenuButtons />
      <p className="me-auto truncate font-medium max-sm:hidden">{t("company")}</p>

      {/* A full page load, so the theme script runs again. */}
      <a href={`/${other}${pathname === "/" ? "" : pathname}`} lang={other} className={`${button} max-sm:me-auto`}>
        <Languages className="size-4" />
        {other === "ar" ? "العربية" : "English"}
      </a>

      <button type="button" onClick={toggleTheme} aria-label={t("theme")} title={t("theme")} className={button}>
        <Moon className="size-4 animate-in spin-in-90 dark:hidden" />
        <Sun className="hidden size-4 animate-in spin-in-90 dark:block" />
      </button>

      <Popover>
        <PopoverTrigger className={`${button} relative`} aria-label={t("alerts")}>
          <Bell className="size-4" />
          <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-red-600 text-xs text-white">
            {ALERTS.length}
          </span>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 space-y-2">
          <p className="font-semibold">{t("alerts")}</p>
          <ul className="space-y-1">
            {ALERTS.map((key) => (
              <li key={key} className="rounded-lg bg-muted p-2 text-sm">
                {t(key)}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t("demo")}</p>
        </PopoverContent>
      </Popover>

      <div className="flex items-center gap-2">
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
          HR
        </span>
        <span className="text-sm max-lg:sr-only">{t("role")}</span>
      </div>
    </header>
  );
}
