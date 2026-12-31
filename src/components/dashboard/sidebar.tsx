"use client";

import { Bot, Calendar, Gauge, Target, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const UPCOMING = [
  ["roster", Upload],
  ["professions", Target],
  ["calendar", Calendar],
  ["copilot", Bot],
] as const;

export function Sidebar() {
  const t = useTranslations("nav");

  return (
    <aside className="flex shrink-0 flex-col gap-1 border-b bg-sidebar p-4 md:w-60 md:border-e md:border-b-0">
      <p className="mb-4 flex items-center gap-2 text-lg font-bold">
        <span aria-hidden className="grid size-9 -rotate-6 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Gauge className="size-5" />
        </span>
        {t("brand")}
      </p>
      <Link href="/" className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2 font-medium text-sidebar-accent-foreground">
        <Gauge className="size-4" />
        {t("simulator")}
      </Link>
      {UPCOMING.map(([key, Icon]) => (
        <span key={key} className="flex items-center gap-2 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted max-md:hidden">
          <Icon className="size-4" />
          {t(key)}
          <span className="ms-auto rounded-full bg-muted px-2 text-xs">{t("soon")}</span>
        </span>
      ))}
    </aside>
  );
}
