import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
let member: { organization_id: string } | null = null;
let failSave = false;

const client = {
  auth: {
    getSession: async () => ({
      data: { session: { user: { id: "u1", email: "a@b.co", user_metadata: { company: "Co" } } } },
    }),
  },
  rpc: async (fn: string, args: object) => {
    calls.push(`${fn} ${JSON.stringify(args)}`);
    return { data: "new-org", error: null };
  },
  from: (table: string) => ({
    select: () => ({ eq: () => ({ limit: () => ({ maybeSingle: async () => ({ data: member, error: null }) }) }) }),
    upsert: async (row: { organization_id: string }) => {
      calls.push(`upsert ${table} ${row.organization_id}`);
      return { error: failSave ? { message: "no" } : null };
    },
  }),
};
vi.mock("../supabase/client", () => ({ supabase: () => client }));

const { saveRoster } = await import("./store");

beforeEach(() => {
  calls.length = 0;
  member = null;
  failSave = false;
});

describe("saveRoster", () => {
  it("creates the company on the first save", async () => {
    expect(await saveRoster("a.csv", [])).toBe(true);
    expect(calls).toEqual(['create_organization {"name_en":"Co","name_ar":"Co"}', "upsert rosters new-org"]);
  });

  it("reuses the company the user already belongs to", async () => {
    member = { organization_id: "org-1" };
    expect(await saveRoster("a.csv", [])).toBe(true);
    expect(calls).toEqual(["upsert rosters org-1"]);
  });

  it("reports a failed save", async () => {
    failSave = true;
    expect(await saveRoster("a.csv", [])).toBe(false);
  });
});
