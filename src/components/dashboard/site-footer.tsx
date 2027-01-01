import { useTranslations } from "next-intl";

export function SiteFooter() {
  const t = useTranslations("landing");
  return (
    <footer className="bg-[#072f20] px-4 py-5 text-xs text-emerald-100 md:px-6">
      <p>{t("footer")}</p>
    </footer>
  );
}
