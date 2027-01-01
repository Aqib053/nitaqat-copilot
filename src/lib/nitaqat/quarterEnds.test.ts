import { describe, expect, it } from "vitest";
import { quarterEnds } from "./quarterEnds";

describe("quarterEnds", () => {
  it("gives the next four quarter ends after the date", () => {
    expect(quarterEnds("2026-12-31")).toEqual(["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"]);
    expect(quarterEnds("2027-02-14")).toEqual(["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"]);
    expect(quarterEnds("2027-11-01")).toEqual(["2027-12-31", "2028-03-31", "2028-06-30", "2028-09-30"]);
  });
});
