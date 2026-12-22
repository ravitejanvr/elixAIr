import { describe,it,expect } from "vitest"; import { readFileSync } from "fs";
const src=readFileSync("src/features/previsit-brief/PreVisitBriefCard.tsx","utf8");
describe("professional brief",()=>{it("patient strip summary print",()=>{expect(src).toContain('data-testid="brief-patient-strip"');expect(src).toContain("Summary");expect(src).toContain("print:");expect(src).toContain("t.historyTitle")})});
