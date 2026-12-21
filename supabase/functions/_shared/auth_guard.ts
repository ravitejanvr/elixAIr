// Emergency containment 2026-12-21: shared auth guard for edge functions.
// Deny by default: service-role, cron secret (if allowed), or a verified
// Supabase user session, optionally with a role in user_roles.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isServiceRoleToken } from "./auth.ts";
import { parseBearer, deny } from "./auth_guard_core.ts";
export { parseBearer, deny };

export interface GuardOptions {
  roles?: string[];          // if set, user must hold one of these roles
  allowServiceRole?: boolean; // default true (inter-function calls)
  allowCronSecret?: boolean;  // x-cron-secret === CRON_SECRET env
}
export type GuardResult =
  | { ok: true; userId: string | null; via: "service_role" | "cron" | "user" }
  | { ok: false; response: Response };


export async function requireAuth(
  req: Request, cors: Record<string,string>, opts: GuardOptions = {},
): Promise<GuardResult> {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const token = parseBearer(req);

  if (opts.allowCronSecret) {
    const secret = Deno.env.get("CRON_SECRET");
    if (secret && req.headers.get("x-cron-secret") === secret) {
      return { ok: true, userId: null, via: "cron" };
    }
  }
  if (!token) return { ok: false, response: deny(cors) };
  if (opts.allowServiceRole !== false && serviceKey && isServiceRoleToken(token, serviceKey)) {
    return { ok: true, userId: null, via: "service_role" };
  }
  if (!url || !serviceKey) return { ok: false, response: deny(cors, 500, "Auth not configured") };
  const admin = createClient(url, serviceKey);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return { ok: false, response: deny(cors) };
  if (opts.roles?.length) {
    const { data: rows } = await admin.from("user_roles")
      .select("role").eq("user_id", data.user.id);
    const held = (rows || []).map((r: { role: string }) => r.role);
    if (!opts.roles.some((r) => held.includes(r))) {
      return { ok: false, response: deny(cors, 403, "Forbidden: insufficient role") };
    }
  }
  return { ok: true, userId: data.user.id, via: "user" };
}
