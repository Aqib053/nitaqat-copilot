import { describe, expect, it } from "vitest";
import { parseSession, sessionCookie } from "./session";

describe("demo session cookie", () => {
  it("round-trips a name and company, including Arabic and separators", () => {
    const cookie = sessionCookie({ name: "سارة", company: "A; B = C Co." });
    expect(parseSession(`theme=x; ${cookie.split(";")[0]}`)).toEqual({ name: "سارة", company: "A; B = C Co." });
  });

  it("is null when missing or damaged", () => {
    expect(parseSession("")).toBeNull();
    expect(parseSession("session=%7Bbroken")).toBeNull();
    expect(parseSession("session=%7B%7D")).toBeNull();
  });
});
