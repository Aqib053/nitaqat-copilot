import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Sidebar } from "@/components/dashboard/sidebar";
import { themeScript } from "@/components/dashboard/theme";
import { Topbar } from "@/components/dashboard/topbar";
import { DirectionProvider } from "@/components/ui/direction";
import { routing } from "@/i18n/routing";
import "../globals.css";

const font = IBM_Plex_Sans_Arabic({
  variable: "--font-sans",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "app" });
  return { title: t("title") };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    // The theme script edits the class before React loads.
    <html lang={locale} dir={dir} className={`${font.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        <NextIntlClientProvider>
          <DirectionProvider direction={dir}>
            <div className="flex min-h-screen flex-col md:flex-row">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <Topbar />
                <main className="flex-1 p-4 md:p-8">{children}</main>
              </div>
            </div>
          </DirectionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
