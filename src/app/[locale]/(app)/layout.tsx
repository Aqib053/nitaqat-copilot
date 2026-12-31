import { useTranslations } from "next-intl";
import { SiteHeader } from "@/components/dashboard/site-header";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("landing");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="w-full flex-1 px-4 py-6 md:px-6">{children}</main>
      <footer className="bg-[#072f20] px-4 py-5 text-xs text-emerald-100 md:px-6">
        <p>{t("footer")}</p>
      </footer>
    </div>
  );
}
