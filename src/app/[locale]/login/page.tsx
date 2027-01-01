import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";
import { SiteFooter } from "@/components/dashboard/site-footer";
import { SiteHeader } from "@/components/dashboard/site-header";
import { Skyline } from "@/components/landing/skyline";
import { routing } from "@/i18n/routing";

export default async function Login({ params }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("login");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      {/* The skyline sits along the bottom, with the card above it. */}
      <main className="relative flex flex-1 flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,#14724c,#0a4d33_55%,#062e1f)]">
        {/* Faint lattice, after the geometric screens of Najdi buildings. */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(45deg,transparent_46%,#fff_46%,#fff_54%,transparent_54%),linear-gradient(-45deg,transparent_46%,#fff_46%,#fff_54%,transparent_54%)] bg-size-[34px_34px]"
        />

        <div className="relative z-10 grid flex-1 place-items-center px-4 pt-10 pb-6">
          <div className="w-full max-w-md rounded-sm border border-t-4 border-t-[#c2a14d] bg-card p-6 text-card-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h1 className="text-xl font-semibold">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
            <LoginForm />
            <p className="mt-4 rounded-sm bg-muted p-3 text-xs">{t("notice")}</p>
          </div>
        </div>

        <div className="relative text-emerald-200">
          <Skyline />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
