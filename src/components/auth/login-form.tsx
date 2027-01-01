"use client";

import { useLocale, useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/session";

const input = "h-10 rounded-sm bg-card";

export function LoginForm() {
  const t = useTranslations("login");
  const locale = useLocale();

  return (
    <form
      className="mt-5 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        signIn({ name: String(data.get("name")).trim(), company: String(data.get("company")).trim() });
        // A full load on purpose: the session cookie changed.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/${locale}`);
      }}
    >
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{t("name")}</span>
        {/* The pattern rejects input that is only spaces. */}
        <Input className={input} name="name" autoComplete="name" required maxLength={60} pattern=".*\S.*" />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{t("company")}</span>
        <Input className={input} name="company" autoComplete="organization" required maxLength={60} pattern=".*\S.*" />
      </label>
      <button type="submit" className="h-11 w-full rounded-sm bg-primary font-semibold text-primary-foreground hover:opacity-90">
        {t("title")}
      </button>
    </form>
  );
}
