import { describe, it, expect } from "vitest";
import { checkInteractionsLoud } from "../../supabase/functions/_shared/drug_interactions";
import { parseBearer, deny } from "../../supabase/functions/_shared/auth_guard_core";

describe("drug interaction loud failure", () => {
  it("404 is unavailable, never clean []", async () => {
    const r = await checkInteractionsLoud(["1","2"], async () => new Response("nf",{status:404}));
    expect(r.status).toBe("unavailable"); expect(r.error).toMatch(/NOT checked/);
  });
  it("network error is unavailable", async () => {
    const r = await checkInteractionsLoud(["1","2"], async () => { throw new Error("down"); });
    expect(r.status).toBe("unavailable");
  });
  it("single drug not applicable", async () => {
    expect((await checkInteractionsLoud(["1"])).status).toBe("not_applicable");
  });
});
describe("auth guard core", () => {
  it("parses bearer, rejects missing", () => {
    expect(parseBearer(new Request("http://x",{headers:{authorization:"Bearer abc"}}))).toBe("abc");
    expect(parseBearer(new Request("http://x"))).toBeNull();
  });
  it("deny is 401 json", async () => {
    const r = deny({}); expect(r.status).toBe(401);
    expect((await r.json()).error).toBe("Unauthorized");
  });
});

import { isServiceRoleToken } from "../../supabase/functions/_shared/auth";
describe("service-role token (N9 unsigned-JWT bypass)", () => {
  it("rejects forged unsigned JWT claiming service_role", () => {
    const payload = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
    expect(isServiceRoleToken(`x.${payload}.forged`, "real-secret-key")).toBe(false);
  });
  it("accepts exact key only", () => {
    expect(isServiceRoleToken("real-secret-key", "real-secret-key")).toBe(true);
    expect(isServiceRoleToken("real-secret-ke", "real-secret-key")).toBe(false);
    expect(isServiceRoleToken("", "real-secret-key")).toBe(false);
  });
});
