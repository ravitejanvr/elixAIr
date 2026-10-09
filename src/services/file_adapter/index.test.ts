/**
 * Regression test (ROADMAP item 14): processUploadedFile() must extract
 * real PDF text and real lab results, end-to-end through the dynamic
 * import wired up in index.ts — not just the lower-level pdfjs-dist
 * primitives tested directly in pdf_extraction.test.ts.
 */
import { describe, expect, it } from "vitest";
import { jsPDF } from "jspdf";
import { processUploadedFile } from "./index";

function pdfFile(lines: string[], name = "test.pdf"): File {
  const doc = new jsPDF();
  lines.forEach((line, i) => doc.text(line, 10, 10 + i * 10));
  const bytes = doc.output("arraybuffer");
  return new File([bytes], name, { type: "application/pdf" });
}

describe("processUploadedFile", () => {
  it("extracts real text from an uploaded PDF (not FileReader.readAsText() garbage)", async () => {
    const file = pdfFile(["Patient reports fever and cough"]);
    const result = await processUploadedFile(file);
    expect(result.file_type).toBe("pdf");
    expect(result.extracted_text).toBe("Patient reports fever and cough");
  });

  it("extracts structured lab results from a real PDF's text", async () => {
    const file = pdfFile(["Hemoglobin: 13.5 g/dL", "WBC: 7200 /uL"], "lab_report.pdf");
    const result = await processUploadedFile(file);
    expect(result.extracted_labs).toEqual([
      { parameter: "Hemoglobin", value: "13.5", unit: "g/dL", reference_range: null, is_abnormal: null },
      { parameter: "WBC", value: "7200", unit: "/uL", reference_range: null, is_abnormal: null },
    ]);
  });

  it("does not attempt extraction for a non-PDF, non-lab-report file", async () => {
    const file = new File(["just some text"], "note.txt", { type: "text/plain" });
    const result = await processUploadedFile(file);
    expect(result.file_type).toBe("other");
    expect(result.extracted_text).toBeUndefined();
  });
});
