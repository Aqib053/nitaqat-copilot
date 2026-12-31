"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Controls, controlClass as button } from "./controls";
import { Logo } from "@/components/logo";
import { Link } from "@/i18n/navigation";

const ALERTS = ["a1", "a2", "a3"] as const;
export function Topbar() {
  const t = useTranslations("topbar");
  const nav = useTranslations("nav");

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b bg-card px-4 md:px-8">
      {/* The sidebar is hidden on phones, so the logo is the way home. */}
      <Link href="/" aria-label={nav("home")} className="shrink-0 md:hidden">
        <Logo className="size-8" />
      </Link>
      <div className="me-auto min-w-0 leading-tight">
        <p className="truncate font-semibold max-sm:hidden">{t("company")}</p>
        <p className="text-xs text-muted-foreground max-sm:hidden">{t("demoAccount")}</p>
      </div>

      <Controls />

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

      <div className="flex items-center gap-2 border-s ps-3 max-[380px]:hidden">
        <span aria-hidden className="grid size-9 text-sm place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
          HR
        </span>
        <span className="text-sm max-lg:sr-only">{t("role")}</span>
      </div>
    </header>
  );
}
