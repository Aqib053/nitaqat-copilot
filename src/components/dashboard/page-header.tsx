import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Keeps page content to a readable width, centred under the full-width header. */
export const container = "mx-auto w-full max-w-[85rem]";

/** White title band with the breadcrumb, title and page actions. */
export function PageHeader({ title, actions, width = container, children }: { title: string; actions?: React.ReactNode; width?: string; children?: React.ReactNode }) {
  const t = useTranslations("page");
  return (
    <header className="-mx-4 mb-5 border-b bg-card px-4 py-4 md:-mx-6 md:px-6">
      <div className={`${width} space-y-2`}>
        <nav aria-label={t("breadcrumb")} className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/" className="text-primary hover:underline">{t("home")}</Link>
          <ChevronRight aria-hidden className="size-3 rtl:rotate-180" />
          <span aria-current="page">{title}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="text-sm text-muted-foreground">{children}</p>
          </div>
          {actions}
        </div>
      </div>
    </header>
  );
}
