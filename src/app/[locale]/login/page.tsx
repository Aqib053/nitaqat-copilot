import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Controls } from "@/components/dashboard/controls";
import { Logo, Wordmark } from "@/components/logo";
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
      <header className="flex h-18 items-center justify-between gap-4 border-b bg-card px-4 md:px-8">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="size-10 shrink-0" />
          <Wordmark className="max-sm:hidden" />
        </Link>
        <div className="flex gap-2">
          <Controls />
        </div>
      </header>

      <main className="grid flex-1 place-items-center p-4">
        <div className="w-full max-w-sm rounded-lg border bg-card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <h1 className="border-s-4 border-primary ps-3 text-xl font-semibold">{t("title")}</h1>
          <p role="status" className="mt-4 rounded-md bg-muted p-3 text-sm">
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
            <button type="submit" className="h-10 w-full cursor-not-allowed rounded-md bg-primary font-semibold text-primary-foreground opacity-50">
              {t("title")}
            </button>
          </fieldset>
          <Link href="/dashboard" className="mt-3 flex h-10 items-center justify-center rounded-md border font-semibold transition-colors hover:bg-muted">
            {t("demo")}
          </Link>
        </div>
      </main>
    </div>
  );
}
