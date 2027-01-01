import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Breadcrumb and title at the top of each app page. */
export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  const t = useTranslations("page");
  return (
    <>
      <nav aria-label={t("breadcrumb")} className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="text-primary hover:underline">{t("home")}</Link>
        <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
        <span aria-current="page">{title}</span>
      </nav>
      <header className="space-y-1 border-b pb-4">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div className="text-sm text-muted-foreground">{children}</div>
      </header>
    </>
  );
}
