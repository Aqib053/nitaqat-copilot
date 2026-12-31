"use client";

import { Bot, Calendar, Gauge, Menu, Target, Upload, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { isNavCollapsed, onRootClassChange, toggleNav } from "./theme";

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
  const hideInRail = rail ? "collapsed:hidden" : "";
  const centerInRail = rail ? "collapsed:justify-center collapsed:px-0" : "";
  const row = `relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm ${centerInRail}`;

  return (
    <>
      <p className={`flex h-16 shrink-0 items-center gap-3 border-b px-4 font-semibold ${centerInRail}`}>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Gauge className="size-4" />
        </span>
        <span className={`truncate ${hideInRail}`}>{t("brand")}</span>
      </p>
      <nav aria-label={t("menu")} className="flex-1 space-y-4 overflow-y-auto p-3">
        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className={`px-3 pb-1 text-xs font-medium text-muted-foreground ${hideInRail}`}>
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
                  <span className={`truncate ${hideInRail}`}>{t(key)}</span>
                </Link>
              ) : (
                <span key={key} title={`${t(key)} (${t("soon")})`} className={`${row} text-muted-foreground`}>
                  <Icon className="size-4 shrink-0" />
                  <span className={`truncate ${hideInRail}`}>{t(key)}</span>
                  <span className={`ms-auto text-xs opacity-70 ${hideInRail}`}>{t("soon")}</span>
                </span>
              ),
            )}
          </div>
        ))}
      </nav>
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-e bg-sidebar transition-[width] duration-300 max-md:hidden collapsed:w-16">
      <Nav rail />
    </aside>
  );
}

/** Hamburger: collapses the sidebar on desktop, opens a drawer on phones. */
export function MenuButtons() {
  const t = useTranslations("nav");
  const rtl = useLocale() === "ar";
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(onRootClassChange, isNavCollapsed, () => false);

  return (
    <>
      <button
        type="button"
        onClick={toggleNav}
        aria-label={t("menu")}
        aria-expanded={!collapsed}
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
