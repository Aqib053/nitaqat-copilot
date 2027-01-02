"use client";

import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { errorKey } from "@/lib/auth/auth";
import { supabase } from "@/lib/supabase/client";
import { configured } from "@/lib/supabase/config";

/** Where the emailed reset link lands: choose a new password. */
export function ResetForm() {
  const t = useTranslations("login");
  const locale = useLocale();
  const [link, setLink] = useState<"checking" | "ok" | "expired">(configured ? "checking" : "expired");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Only a reset link opens the form, so a signed-in browser left unattended does not.
  useEffect(() => {
    if (!configured) return;
    const auth = supabase().auth;
    const { data } = auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setLink("ok");
    });
    // The recovery event is queued during initialisation, so look just after it.
    void auth.initialize().then(() => setTimeout(() => setLink((now) => (now === "checking" ? "expired" : now)), 100));
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(password: string) {
    setBusy(true);
    setError("");
    const { error } = await supabase().auth.updateUser({ password });
    if (error) {
      setBusy(false);
      return setError(t(errorKey(error.code)));
    }
    // A full load on purpose: the proxy has to see the session cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/${locale}`);
  }

  return (
    <>
      <h1 className="text-xl font-semibold">{t("forgotTitle")}</h1>
      {link === "checking" && (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {t("checking")}
        </p>
      )}
      {link === "expired" && (
        <>
          <p role="alert" className="mt-4 text-sm text-destructive">
            {t("resetExpired")}
          </p>
          <Link href="/login" className="mt-4 block text-center text-sm font-medium text-primary hover:underline">
            {t("backToLogin")}
          </Link>
        </>
      )}
      {link === "ok" && (
        <form
          className="mt-1 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(String(new FormData(e.currentTarget).get("password")));
          }}
        >
          <p className="text-sm text-muted-foreground">{t("newPasswordIntro")}</p>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>{t("newPassword")}</span>
            <Input className="h-10 rounded-sm bg-card" name="password" type="password" autoComplete="new-password" required minLength={8} />
            <span className="block text-xs font-normal text-muted-foreground">{t("passwordHint")}</span>
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-primary font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
            {busy ? t("wait") : t("savePassword")}
          </button>
        </form>
      )}
    </>
  );
}
