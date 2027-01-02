import { describe, expect, it } from "vitest";
import { errorKey, needsLogin, profileOf } from "./auth";

describe("needsLogin", () => {
  const locales = ["en", "ar"];

  it("protects every localised page except log-in and password reset", () => {
    expect(needsLogin("/en", locales)).toBe("en");
    expect(needsLogin("/ar/dashboard", locales)).toBe("ar");
    expect(needsLogin("/en/login", locales)).toBeNull();
    // The emailed link arrives signed out; the code in it is exchanged in the browser.
    expect(needsLogin("/en/reset", locales)).toBeNull();
  });

  it("leaves paths without a locale to the locale redirect", () => {
    expect(needsLogin("/", locales)).toBeNull();
    expect(needsLogin("/dashboard", locales)).toBeNull();
  });
});

describe("errorKey", () => {
  it("names the errors the user can act on", () => {
    expect(errorKey("invalid_credentials")).toBe("errorCredentials");
    expect(errorKey("user_already_exists")).toBe("errorExists");
    expect(errorKey("weak_password")).toBe("errorWeak");
    expect(errorKey("email_not_confirmed")).toBe("errorUnconfirmed");
    expect(errorKey("over_email_send_rate_limit")).toBe("errorRateLimit");
    expect(errorKey("over_request_rate_limit")).toBe("errorRateLimit");
    expect(errorKey("same_password")).toBe("errorSame");
  });

  it("falls back to a general message", () => {
    expect(errorKey("something_new")).toBe("errorGeneric");
    expect(errorKey(undefined)).toBe("errorGeneric");
  });
});

describe("profileOf", () => {
  it("reads the name and company saved at sign-up", () => {
    expect(profileOf({ email: "a@b.co", user_metadata: { name: "سارة", company: "Co" } })).toEqual({
      name: "سارة",
      company: "Co",
    });
  });

  it("falls back to the email when details are missing or not text", () => {
    expect(profileOf({ email: "a@b.co", user_metadata: { company: 5 } })).toEqual({ name: "a@b.co", company: "a@b.co" });
  });
});
