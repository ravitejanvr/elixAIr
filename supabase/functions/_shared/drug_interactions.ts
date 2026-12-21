// Drug-interaction check with LOUD failure (emergency containment 2026-12-21).
// Previously a retired RxNav endpoint (HTTP 404) was converted to [] —
// indistinguishable from "no interactions". Now failure is explicit and
// must force manual review; it must never read as a clean result.
export interface InteractionFlag {
  interaction_warning: boolean;
  severity: "mild" | "moderate" | "severe";
  drug_a: string; drug_b: string; description: string;
}
export interface InteractionCheckResult {
  status: "ok" | "unavailable" | "not_applicable";
  flags: InteractionFlag[];
  error?: string;
}
export async function checkInteractionsLoud(
  rxcuis: string[],
  fetchFn: typeof fetch = fetch,
  base = "https://rxnav.nlm.nih.gov/REST",
): Promise<InteractionCheckResult> {
  if (rxcuis.length < 2) return { status: "not_applicable", flags: [] };
  try {
    const res = await fetchFn(`${base}/interaction/list.json?rxcuis=${rxcuis.join("+")}`);
    if (!res.ok) {
      return { status: "unavailable", flags: [],
        error: `Drug interaction service unavailable (HTTP ${res.status}). Interactions NOT checked — manual review required.` };
    }
    const data = await res.json();
    const pairs = data?.fullInteractionTypeGroup?.[0]?.fullInteractionType || [];
    const flags: InteractionFlag[] = [];
    for (const pair of pairs) {
      const desc = pair.interactionPair?.[0];
      if (!desc) continue;
      const raw = (desc.severity || "").toLowerCase();
      const severity = /high|severe|serious/.test(raw) ? "severe"
        : /moderate|significant/.test(raw) ? "moderate" : "mild";
      const names = pair.minConcept?.map((c: { name: string }) => c.name) || [];
      flags.push({ interaction_warning: true, severity,
        drug_a: names[0] || "Unknown", drug_b: names[1] || "Unknown",
        description: desc.description || "Potential interaction detected." });
    }
    return { status: "ok", flags };
  } catch (e) {
    return { status: "unavailable", flags: [],
      error: `Drug interaction check failed (${e instanceof Error ? e.message : "network error"}). Interactions NOT checked — manual review required.` };
  }
}
