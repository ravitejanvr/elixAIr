/**
 * Regression tests (ROADMAP item 14): the old extractTextFromFile() read a
 * PDF's raw binary bytes with FileReader.readAsText(), which produced
 * garbage for every real PDF — nothing tested this before, so nothing would
 * have failed when it broke. This test generates an actual PDF (via jsPDF,
 * already a dependency) and round-trips it through the real pdfjs-dist
 * extraction path, asserting the real text comes back — not a mock.
 */
import { describe, expect, it } from "vitest";
import { jsPDF } from "jspdf";
import { extractPageText, extractPdfPages, loadPdfDocument, pageNeedsOcr, renderPageToCanvas } from "./pdf_extraction";

function pdfFile(lines: string[], name = "test.pdf"): File {
  const doc = new jsPDF();
  lines.forEach((line, i) => doc.text(line, 10, 10 + i * 10));
  const bytes = doc.output("arraybuffer");
  return new File([bytes], name, { type: "application/pdf" });
}

describe("extractPdfPages", () => {
  it("extracts real text from a real PDF, not the garbage FileReader.readAsText() produced", async () => {
    const file = pdfFile(["Hello this is a test PDF for extraction"]);
    const pages = await extractPdfPages(file);
    expect(pages).toEqual(["Hello this is a test PDF for extraction"]);
  });

  it("preserves line breaks so extractLabResults()'s line-based regexes still match", async () => {
    const file = pdfFile(["Hemoglobin: 13.5 g/dL", "WBC: 7200 /uL"]);
    const pages = await extractPdfPages(file);
    expect(pages[0]).toBe("Hemoglobin: 13.5 g/dL\nWBC: 7200 /uL");
  });

  it("returns an empty string for a page with no text layer (a scanned/image-only page)", async () => {
    const doc = new jsPDF();
    doc.setFillColor(200, 200, 200);
    doc.rect(0, 0, 50, 50, "F"); // no text added at all
    const bytes = doc.output("arraybuffer");
    const file = new File([bytes], "scanned.pdf", { type: "application/pdf" });
    const pages = await extractPdfPages(file);
    expect(pages).toEqual([""]);
  });
});

describe("pageNeedsOcr", () => {
  it("is true for empty or near-empty text", () => {
    expect(pageNeedsOcr("")).toBe(true);
    expect(pageNeedsOcr("  ")).toBe(true);
    expect(pageNeedsOcr("a")).toBe(true);
  });

  it("is false once there's real extracted text", () => {
    expect(pageNeedsOcr("Hemoglobin: 13.5 g/dL")).toBe(false);
  });
});

describe("loadPdfDocument / extractPageText", () => {
  it("exposes the lower-level primitives extractPdfPages is built from", async () => {
    const file = pdfFile(["Fever and chills for 2 days"]);
    const pdf = await loadPdfDocument(file);
    expect(pdf.numPages).toBe(1);
    const text = await extractPageText(pdf, 1);
    expect(text).toBe("Fever and chills for 2 days");
  });
});

describe("renderPageToCanvas (OCR rendering step — see ocr_fallback.ts)", () => {
  // Documents a real, known environment limitation rather than leaving it
  // silently untested: jsdom's canvas.getContext("2d") returns null without
  // the native `canvas` npm package, which failed to build in the sandbox
  // this was developed in (missing system pangocairo/Cairo headers,
  // confirmed directly — not guessed). This function, and the OCR recognition
  // it feeds (ocr_fallback.ts's ocrPage()), work in a real browser's native
  // Canvas; this test only pins down what actually happens here.
  it("throws clearly when no real 2D canvas context is available, instead of failing silently", async () => {
    const file = pdfFile(["some text"]);
    const pdf = await loadPdfDocument(file);
    const canvas = document.createElement("canvas");
    await expect(renderPageToCanvas(pdf, 1, canvas)).rejects.toThrow(/Canvas 2D context unavailable/);
  });
});
