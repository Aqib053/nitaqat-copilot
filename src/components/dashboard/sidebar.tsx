"use client";

import { Bot, Calendar, Gauge, Menu, Target, Upload, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { isNavPinned, onRootClassChange, toggleNav } from "./theme";

type Item = { key: string; icon: LucideIcon; href?: "/" };

const GROUPS: { title: string; items: Item[] }[] = [
  { title: "overview", items: [{ key: "simulator", icon: Gauge, href: "/" }] },
  {
    title: "workforce",
    items: [
      { key: "roster", icon: Upload },
      { key: "professions", icon: Target },
    ],
  },
  {
    title: "compliance",
    items: [
      { key: "calendar", icon: Calendar },
      { key: "copilot", icon: Bot },
    ],
  },
];

const menuButton =
  "size-10 shrink-0 place-items-center rounded-lg transition-colors hover:bg-muted";

/** `rail` lets the desktop sidebar shrink to icons; the drawer never does. */
function Nav({ rail, onNavigate }: { rail?: boolean; onNavigate?: () => void }) {
  const t = useTranslations("nav");
  // Fade rather than hide, so nothing jumps while the width animates.
  const fade = `transition-opacity duration-200 ${rail ? "rail:opacity-0" : ""}`;
  const row = "relative flex h-10 items-center gap-3 overflow-hidden rounded-lg px-3 text-sm whitespace-nowrap";

  return (
    <>
      <p className="flex h-16 shrink-0 items-center gap-3 overflow-hidden border-b px-4 font-semibold whitespace-nowrap">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Gauge className="size-4" />
        </span>
        <span className={fade}>{t("brand")}</span>
      </p>
      <nav aria-label={t("menu")} className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-3">
        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className={`px-3 pb-1 text-xs font-medium whitespace-nowrap text-muted-foreground ${fade}`}>
              {t(group.title)}
            </p>
            {group.items.map(({ key, icon: Icon, href }) =>
              href ? (
                <Link
                  key={key}
                  href={href}
                  onClick={onNavigate}
                  aria-current="page"
                  title={t(key)}
                  className={`${row} bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-primary`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className={fade}>{t(key)}</span>
                </Link>
              ) : (
                <span key={key} title={`${t(key)} (${t("soon")})`} className={`${row} text-muted-foreground`}>
                  <Icon className="size-4 shrink-0" />
                  <span className={fade}>{t(key)}</span>
                  <span className={`ms-auto text-xs ${fade}`}>{t("soon")}</span>
                </span>
              ),
            )}
          </div>
        ))}
      </nav>
    </>
  );
}

/** Icons only until hovered; it then opens over the page. Pinning makes room for it. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 z-30 h-screen w-16 shrink-0 transition-[width] duration-300 max-md:hidden pinned:w-64">
      <div className="absolute inset-y-0 start-0 flex w-64 flex-col overflow-hidden border-e bg-sidebar transition-[width,box-shadow] duration-300 ease-out not-rail:shadow-xl rail:w-16 pinned:shadow-none!">
        <Nav rail />
      </div>
    </aside>
  );
}

/** Desktop: pins the sidebar open. Phones: hamburger that opens a drawer. */
export function MenuButtons() {
  const t = useTranslations("nav");
  const rtl = useLocale() === "ar";
  const [open, setOpen] = useState(false);
  const pinned = useSyncExternalStore(onRootClassChange, isNavPinned, () => false);

  return (
    <>
      <button
        type="button"
        onClick={toggleNav}
        aria-label={t("pin")}
        title={t("pin")}
        aria-pressed={pinned}
        className={`${menuButton} hidden md:grid`}
      >
        <Menu className="size-5" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger aria-label={t("menu")} className={`${menuButton} grid md:hidden`}>
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent side={rtl ? "right" : "left"} className="gap-0 bg-sidebar">
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          <Nav onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
