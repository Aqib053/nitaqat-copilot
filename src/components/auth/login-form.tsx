"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { errorKey } from "@/lib/auth/auth";
import { supabase } from "@/lib/supabase/client";
import { configured } from "@/lib/supabase/config";

const input = "h-10 rounded-sm bg-card";

/** Email and password, for both logging in and creating an account. */
export function LoginForm() {
  const t = useTranslations("login");
  const locale = useLocale();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  // A full load on purpose: the proxy has to see the new session cookie.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  const goHome = () => window.location.assign(`/${locale}`);

  // An email confirmation link lands here with a code, which the client exchanges for a session.
  useEffect(() => {
    if (!configured || !new URLSearchParams(window.location.search).has("code")) return;
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (session) window.location.assign(`/${locale}`);
    });
    return () => data.subscription.unsubscribe();
  }, [locale]);

  async function submit(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const email = text("email");
    const password = String(form.get("password"));
    setBusy(true);
    setMessage(null);
    const { data, error } = creating
      ? await supabase().auth.signUp({
          email,
          password,
          options: {
            data: { name: text("name"), company: text("company") },
            emailRedirectTo: `${window.location.origin}/${locale}/login`,
          },
        })
      : await supabase().auth.signInWithPassword({ email, password });

    if (data.session) return goHome();
    setBusy(false);
    // No error and no session: Supabase is waiting for the email to be confirmed.
    setMessage(error ? { text: t(errorKey(error.code)), error: true } : { text: t("checkEmail"), error: false });
  }

  if (!configured) {
    return (
      <p role="alert" className="mt-5 rounded-sm bg-muted p-3 text-sm">
        {t("notConfigured")}
      </p>
    );
  }

  return (
    <>
      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(new FormData(e.currentTarget));
        }}
      >
        {creating &&
          (["name", "company"] as const).map((key) => (
            <label key={key} className="block space-y-1.5 text-sm font-medium">
              <span>{t(key)}</span>
              {/* The pattern rejects input that is only spaces. */}
              <Input
                className={input}
                name={key}
                autoComplete={key === "name" ? "name" : "organization"}
                required
                maxLength={60}
                pattern=".*\S.*"
              />
            </label>
          ))}
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t("email")}</span>
          <Input className={input} name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span>{t("password")}</span>
          <Input
            className={input}
            name="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            required
            minLength={creating ? 8 : undefined}
          />
          {creating && <span className="block text-xs font-normal text-muted-foreground">{t("passwordHint")}</span>}
        </label>

        {message && (
          <p role={message.error ? "alert" : "status"} className={`text-sm ${message.error ? "text-destructive" : ""}`}>
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-sm bg-primary font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {busy ? t("wait") : creating ? t("create") : t("title")}
        </button>
      </form>
      <button
        type="button"
        className="mt-3 w-full text-sm font-medium text-primary underline-offset-4 hover:underline"
        onClick={() => {
          setCreating(!creating);
          setMessage(null);
        }}
      >
        {creating ? t("haveAccount") : t("noAccount")}
      </button>
    </>
  );
}
