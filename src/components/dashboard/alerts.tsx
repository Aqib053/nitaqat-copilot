"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from "@/i18n/navigation";
import { countByWindow, dueDocuments } from "@/lib/compliance/expiry";
import { MOCK_AS_OF, MOCK_EMPLOYEES } from "@/lib/mock/company";
import { useRoster, useRosterStatus } from "@/lib/roster/store";
import { controlClass } from "./controls";

/** The bell: what has expired or is about to, from the roster. */
export function Alerts() {
  const t = useTranslations("topbar");
  const roster = useRoster();
  const { loading } = useRosterStatus();
  // Nothing while loading, so demo counts never pose as the user's own.
  const counts = loading ? null : countByWindow(dueDocuments(roster?.employees ?? MOCK_EMPLOYEES, roster?.asOf ?? MOCK_AS_OF));
  const urgent = counts ? counts.expired + counts.d30 : 0;
  const lines = counts
    ? ([
        ["expired", counts.expired],
        ["soon", counts.d30],
        ["later", counts.d60 + counts.d90],
      ] as const).filter(([, count]) => count > 0)
    : [];

  return (
    <Popover>
      <PopoverTrigger className={`${controlClass} relative`} aria-label={t("alerts")}>
        <Bell className="size-4" />
        {urgent > 0 && (
          <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-700 px-1 text-xs text-white">
            {urgent > 99 ? "99+" : urgent}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-0 rounded-sm p-0">
        <p className="border-b px-3 py-2 font-semibold">{t("alerts")}</p>
        <ul className="divide-y">
          {lines.map(([key, count]) => (
            <li key={key} className="px-3 py-2 text-sm">{t(key, { count })}</li>
          ))}
          {counts && lines.length === 0 && <li className="px-3 py-2 text-sm">{t("noAlerts")}</li>}
        </ul>
        <Link href="/calendar" className="block border-t px-3 py-2 text-sm font-semibold text-primary hover:bg-muted">
          {t("openCalendar")}
        </Link>
        {counts && !roster && <p className="border-t px-3 py-2 text-xs text-muted-foreground">{t("demo")}</p>}
      </PopoverContent>
    </Popover>
  );
}
