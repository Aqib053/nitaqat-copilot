"use client";

import { useLocale, useTranslations } from "next-intl";
import { LoaderCircle, MailCheck } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Input } from "@/components/ui/input";
import { errorKey } from "@/lib/auth/auth";
import { supabase } from "@/lib/supabase/client";
import { configured } from "@/lib/supabase/config";

const input = "h-10 rounded-sm bg-card";
const primary = "flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-primary font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60";
const link = "w-full text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-60";

/** Long enough for the spinner to read as a step, not a flicker. */
const SWITCH_MS = 400;

// Read once: a confirmation link arrives as a full page load.
const subscribe = () => () => {};

/** The whole log-in card: log in, create an account, then wait for the confirmation email. */
export function LoginForm() {
  const t = useTranslations("login");
  const locale = useLocale();
  const [mode, setMode] = useState<"login" | "create" | "forgot">("login");
  const creating = mode === "create";
  const forgot = mode === "forgot";
  const [busy, setBusy] = useState(false);
  const [switching, setSwitching] = useState(false);
  /** Kept so it survives moving between the steps. */
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  /** The address an email was sent to. */
  const [sentTo, setSentTo] = useState("");
  const query = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const params = new URLSearchParams(query);
  // Opened in another browser the code signs nobody in, but the address is confirmed.
  const notice = params.has("error_code")
    ? { text: t("errorLink"), error: true }
    : params.has("code")
      ? { text: t("confirmed"), error: false }
      : null;
  const shown = message ?? (mode === "login" ? notice : null);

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

  const emailRedirectTo = () => `${window.location.origin}/${locale}/login`;

  const sendReset = (email: string) =>
    supabase().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/${locale}/reset` });

  const switchTo = (next: typeof mode) => {
    setSwitching(true);
    setMessage(null);
    setTimeout(() => {
      setSentTo("");
      setMode(next);
      setSwitching(false);
    }, SWITCH_MS);
  };

  async function resend() {
    setBusy(true);
    const { error } = forgot
      ? await sendReset(sentTo)
      : await supabase().auth.resend({ type: "signup", email: sentTo, options: { emailRedirectTo: emailRedirectTo() } });
    setBusy(false);
    setMessage(error ? { text: t(errorKey(error.code)), error: true } : { text: t("resent"), error: false });
  }

  async function submit(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const email = text("email");
    const password = String(form.get("password"));
    setBusy(true);
    setMessage(null);
    if (forgot) {
      const { error } = await sendReset(email);
      setBusy(false);
      if (error) setMessage({ text: t(errorKey(error.code)), error: true });
      else setSentTo(email);
      return;
    }
    const { data, error } = creating
      ? await supabase().auth.signUp({
          email,
          password,
          options: {
            data: { name: text("name"), company: text("company") },
            emailRedirectTo: emailRedirectTo(),
          },
        })
      : await supabase().auth.signInWithPassword({ email, password });

    if (data.session) return goHome();
    setBusy(false);
    // No error and no session: Supabase is waiting for the email to be confirmed.
    if (error) setMessage({ text: t(errorKey(error.code)), error: true });
    else setSentTo(email);
  }

  const status = shown && (
    <p role={shown.error ? "alert" : "status"} className={`text-sm ${shown.error ? "text-destructive" : "font-medium"}`}>
      {shown.text}
    </p>
  );

  const heading = (title: string, intro: string) => (
    <>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{intro}</p>
    </>
  );

  if (!configured) {
    return (
      <>
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p role="alert" className="mt-5 rounded-sm bg-muted p-3 text-sm">
          {t("notConfigured")}
        </p>
      </>
    );
  }

  if (switching) {
    return (
      <div role="status" className="grid min-h-72 place-items-center">
        <LoaderCircle aria-hidden className="size-8 animate-spin text-primary" />
        <span className="sr-only">{t("wait")}</span>
      </div>
    );
  }

  if (sentTo) {
    return (
      <div className="space-y-4 text-center animate-in fade-in duration-300">
        <MailCheck aria-hidden className="mx-auto size-12 text-primary" />
        <div>
          {heading(t("checkTitle"), t(forgot ? "resetSent" : "checkText"))}
          <p dir="ltr" className="mt-1 font-semibold wrap-anywhere">{sentTo}</p>
        </div>
        <p className="text-sm text-muted-foreground">{t("checkSpam")}</p>
        {status}
        <button
          type="button"
          className={primary}
          onClick={() => switchTo("login")}
        >
          {t("backToLogin")}
        </button>
        <button type="button" className={link} disabled={busy} onClick={() => void resend()}>
          {t("resend")}
        </button>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
      {creating
        ? heading(t("create"), t("createIntro"))
        : forgot
          ? heading(t("forgotTitle"), t("forgotIntro"))
          : heading(t("title"), t("intro"))}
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
          <Input
            className={input}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
        {!forgot && (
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
        )}
        {mode === "login" && (
          <button type="button" className={`${link} text-end`} onClick={() => switchTo("forgot")}>
            {t("forgot")}
          </button>
        )}

        {status}

        <button
          type="submit"
          disabled={busy}
          className={primary}
        >
          {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {busy ? t("wait") : creating ? t("create") : forgot ? t("sendLink") : t("title")}
        </button>
      </form>
      <button
        type="button"
        className={`mt-3 ${link}`}
        onClick={() => switchTo(mode === "login" ? "create" : "login")}
      >
        {creating ? t("haveAccount") : forgot ? t("backToLogin") : t("noAccount")}
      </button>
    </div>
  );
}
