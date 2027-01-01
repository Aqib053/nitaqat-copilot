"use client";

import { Bot, Calendar, ChevronDown, Gauge, Target, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Link } from "@/i18n/navigation";

const SERVICES = [
  ["dashboard", Gauge],
  ["roster", Upload],
  ["professions", Target],
  ["calendar", Calendar],
  ["copilot", Bot],
] as const;

function Menu({
  label,
  children,
}: {
  label: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="group flex h-full items-center gap-1 border-b-2 border-transparent px-4 transition-colors hover:text-primary data-popup-open:border-primary data-popup-open:text-primary">
        {label}
        <ChevronDown aria-hidden className="size-4 transition-transform group-data-popup-open:rotate-180" />
      </PopoverTrigger>
      <PopoverContent align="center" sideOffset={1} className="w-80 gap-0 rounded-md p-1">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

export function HeaderNav() {
  const t = useTranslations("landing");
  const nav = useTranslations("nav");
  const item = "flex items-start gap-3 rounded px-3 py-2.5";

  return (
    <nav aria-label={nav("menu")} className="flex h-full text-sm font-medium max-lg:hidden">
      <Menu label={t("services")}>
        {(close) =>
          SERVICES.map(([key, Icon]) => {
            const body = (
              <>
                <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{nav(key)}</span>
                  <span className="block text-xs font-normal text-muted-foreground">{t(`d_${key}`)}</span>
                </span>
              </>
            );
            return key === "dashboard" || key === "roster" ? (
              <Link key={key} href={`/${key}`} onClick={close} className={`${item} hover:bg-accent`}>
                {body}
              </Link>
            ) : (
              <div key={key} className={item}>
                {body}
                <span className="shrink-0 rounded bg-muted px-1.5 text-xs text-muted-foreground">{nav("soon")}</span>
              </div>
            );
          })
        }
      </Menu>
      <Menu label={t("howItWorks")}>
        {(close) => (
          <>
            <ol>
              {(["s1", "s2", "s3"] as const).map((step, i) => (
                <li key={step} className={item}>
                  <span className="font-bold text-primary">{i + 1}</span>
                  {t(step)}
                </li>
              ))}
            </ol>
            <a href="#how" onClick={close} className="block border-t px-3 py-2.5 font-semibold text-primary hover:underline">
              {t("seeSteps")}
            </a>
          </>
        )}
      </Menu>
    </nav>
  );
}
