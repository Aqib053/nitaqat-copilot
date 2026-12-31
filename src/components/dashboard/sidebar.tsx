"use client";

import { Bot, Calendar, Gauge, Target, Upload, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo, Wordmark } from "@/components/logo";
import { Link } from "@/i18n/navigation";

type Item = { key: string; icon: LucideIcon; href?: "/simulator" };

const GROUPS: { title: string; items: Item[] }[] = [
  { title: "overview", items: [{ key: "simulator", icon: Gauge, href: "/simulator" }] },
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

/** Labels fade out while the sidebar is shrunk to icons. */
function Nav() {
  const t = useTranslations("nav");
  // Fade rather than hide, so nothing jumps while the width animates.
  const fade = "transition-opacity duration-200 rail:opacity-0";
  const row = "relative flex h-10 items-center gap-3 overflow-hidden rounded-lg px-3 text-sm whitespace-nowrap";

  return (
    <>
      <Link
        href="/"
        title={t("home")}
        className="flex h-16 shrink-0 items-center gap-3 overflow-hidden border-b px-4 font-semibold whitespace-nowrap"
      >
        <Logo className="size-8 shrink-0" />
        <Wordmark className={fade} />
      </Link>
      <nav aria-label={t("menu")} className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto p-3">
        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {/* Fixed height, so icons stay put: a divider when shrunk, the title when open. */}
            <p className="relative flex h-6 items-center px-3 text-xs font-medium whitespace-nowrap text-muted-foreground">
              <span className={fade}>{t(group.title)}</span>
              <span aria-hidden className="absolute inset-x-2 hidden h-px bg-border rail:block" />
            </p>
            {group.items.map(({ key, icon: Icon, href }) =>
              href ? (
                <Link
                  key={key}
                  href={href}
                  aria-current="page"
                  title={t(key)}
                  className={`${row} bg-primary/12 font-medium text-primary`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className={fade}>{t(key)}</span>
                </Link>
              ) : (
                <span key={key} title={`${t(key)} (${t("soon")})`} className={`${row} text-muted-foreground transition-colors hover:bg-muted`}>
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

/** Icons only until hovered or focused; it then opens over the page. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 z-30 h-screen w-16 shrink-0 max-md:hidden">
      <div className="absolute inset-y-0 start-0 flex w-64 flex-col overflow-hidden border-e bg-sidebar transition-[width,box-shadow] duration-300 ease-out not-rail:shadow-xl rail:w-16">
        <Nav />
      </div>
    </aside>
  );
}
