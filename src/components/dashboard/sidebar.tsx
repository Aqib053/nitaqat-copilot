"use client";

import { Bot, Calendar, Gauge, Languages, Target, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const UPCOMING = [
  ["roster", Upload],
  ["professions", Target],
  ["calendar", Calendar],
  ["copilot", Bot],
] as const;

export function Sidebar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const other = locale === "ar" ? "en" : "ar";
  const pathname = usePathname();

  return (
    <aside className="flex shrink-0 flex-col gap-1 border-b bg-sidebar p-4 md:w-60 md:border-e md:border-b-0">
      <p className="mb-4 text-lg font-bold">{t("brand")}</p>
      <Link href="/" className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2 font-medium">
        <Gauge className="size-4" />
        {t("simulator")}
      </Link>
      {UPCOMING.map(([key, Icon]) => (
        <span key={key} className="flex items-center gap-2 px-3 py-2 text-muted-foreground max-md:hidden">
          <Icon className="size-4" />
          {t(key)}
          <span className="ms-auto text-xs">{t("soon")}</span>
        </span>
      ))}
      <Link
        href={pathname}
        locale={other}
        lang={other}
        className="mt-auto flex items-center gap-2 rounded-lg border px-3 py-2"
      >
        <Languages className="size-4" />
        {other === "ar" ? "العربية" : "English"}
      </Link>
    </aside>
  );
}
