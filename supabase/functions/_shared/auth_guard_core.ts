export function parseBearer(req: Request): string | null {
  const h = req.headers.get("authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}
export function deny(cors: Record<string,string>, status = 401, error = "Unauthorized"): Response {
  return new Response(JSON.stringify({ error }), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
}
