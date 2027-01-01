import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { RosterUpload } from "@/components/dashboard/roster-upload";
import { routing } from "@/i18n/routing";

export default async function Page({ params }: PageProps<"/[locale]/roster">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <RosterUpload />;
}
