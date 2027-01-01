import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/dashboard/site-footer";
import { SiteHeader } from "@/components/dashboard/site-header";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Layout only until Supabase Auth is connected: the form is disabled. */
export default async function Login({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("login");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="grid flex-1 place-items-center px-4 py-12">
        <div className="w-full max-w-md rounded-sm border border-t-4 border-t-primary bg-card p-6">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <p role="status" className="mt-4 rounded-sm bg-muted p-3 text-sm">
            {t("notice")}
          </p>
          <fieldset disabled className="mt-4 space-y-3">
            <label className="block space-y-1 text-sm">
              <span>{t("email")}</span>
              <Input type="email" autoComplete="email" />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t("password")}</span>
              <Input type="password" autoComplete="current-password" />
            </label>
            <button type="submit" className="h-10 w-full cursor-not-allowed rounded-sm bg-primary font-semibold text-primary-foreground opacity-50">
              {t("title")}
            </button>
          </fieldset>
          <Link href="/dashboard" className="mt-3 flex h-10 items-center justify-center rounded-sm border font-semibold transition-colors hover:bg-muted">
            {t("demo")}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
