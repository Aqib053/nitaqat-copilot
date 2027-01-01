"use client";

import { Languages, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { toggleTheme } from "./theme";

export const controlClass =
  "flex h-10 items-center gap-2 rounded-md border bg-card px-3 text-foreground transition-colors hover:bg-muted";

/** Language switch and dark mode toggle. */
export function Controls() {
  const t = useTranslations("topbar");
  const other = useLocale() === "ar" ? "en" : "ar";
  const pathname = usePathname();

  return (
    <>
      {/* A full page load, so the theme script runs again. */}
      <a href={`/${other}${pathname === "/" ? "" : pathname}`} lang={other} className={controlClass}>
        <Languages className="size-4" />
        <span className="max-[380px]:sr-only">{other === "ar" ? "العربية" : "English"}</span>
      </a>
      <button type="button" onClick={toggleTheme} aria-label={t("theme")} title={t("theme")} className={controlClass}>
        <Moon className="size-4 animate-in spin-in-90 dark:hidden" />
        <Sun className="hidden size-4 animate-in spin-in-90 dark:block" />
      </button>
    </>
  );
}
