/**
 * File Adapter — V4 Pipeline Integration
 *
 * Extracts structured clinical data from uploaded files:
 * - PDFs: real text-layer extraction, with OCR fallback for scanned pages
 *   (ROADMAP item 14 — see pdf_extraction.ts/ocr_fallback.ts)
 * - Images: not handled (no placeholder is actually attached today, despite
 *   this comment's earlier claim — detectFileType() still classifies them,
 *   but extractTextFromFile() is never called for "image")
 * - Lab reports: structured lab result extraction (regexes over the PDF
 *   text extracted above)
 *
 * Output feeds into SessionContextManager.
 *
 * 🚫 RAW STRING USAGE FORBIDDEN BEYOND EXTRACTION
 */

import type { PipelineLabResult } from "../pipeline/types";
import type { UploadedFile } from "../session_context/types";

/**
 * Process an uploaded file and extract structured data.
 * Returns an UploadedFile with extracted content.
 */
export async function processUploadedFile(
  file: File
): Promise<UploadedFile> {
  const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const fileType = detectFileType(file);

  const result: UploadedFile = {
    file_id: fileId,
    file_name: file.name,
    file_type: fileType,
    uploaded_at: new Date().toISOString(),
  };

  if (fileType === "pdf" || fileType === "lab_report") {
    result.extracted_text = await extractTextFromFile(file);
    if (result.extracted_text) {
      result.extracted_labs = extractLabResults(result.extracted_text);
    }
  }

  return result;
}

/**
 * Detect file type from MIME type and name.
 */
function detectFileType(file: File): UploadedFile["file_type"] {
  if (file.type === "application/pdf") return "pdf";
  if (file.type.startsWith("image/")) return "image";
  if (file.name.toLowerCase().includes("lab") || file.name.toLowerCase().includes("report")) {
    return "lab_report";
  }
  return "other";
}

/**
 * Extract text from a PDF (ROADMAP item 14): real text-layer extraction via
 * pdfjs-dist, with an OCR fallback (tesseract.js) for any page that has no
 * text layer at all (a scanned/image-only page). Previously this read the
 * file's raw bytes as plain text via FileReader, which produced garbage for
 * every real PDF — see pdf_extraction.ts's header comment for why pdfjs-dist
 * is used the way it is here.
 *
 * pdf_extraction.ts/ocr_fallback.ts are imported dynamically, not at module
 * top level: pdfjs-dist + tesseract.js add ~1.9MB (~580KB gzipped) to the
 * bundle — measured directly, before vs. after — and this function is the
 * only call site in the app. Loading that eagerly would make every user pay
 * for it on every page load; a dynamic import fetches it only when someone
 * actually uploads a PDF.
 */
async function extractTextFromFile(file: File): Promise<string> {
  try {
    const { loadPdfDocument, extractPageText, pageNeedsOcr, renderPageToCanvas } = await import("./pdf_extraction");
    const pdf = await loadPdfDocument(file);
    const pageTexts: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      let text = await extractPageText(pdf, i);
      if (pageNeedsOcr(text)) {
        const { ocrPage } = await import("./ocr_fallback");
        const canvas = document.createElement("canvas");
        await renderPageToCanvas(pdf, i, canvas);
        text = await ocrPage(canvas);
      }
      pageTexts.push(text);
    }
    return pageTexts.join("\n");
  } catch (e) {
    console.error("PDF text extraction failed:", e);
    return "";
  }
}

/**
 * Extract structured lab results from text.
 * Pattern: parameter_name: value unit (reference_range)
 */
function extractLabResults(text: string): PipelineLabResult[] {
  const results: PipelineLabResult[] = [];
  const lines = text.split("\n");

  // Common lab patterns
  const LAB_PATTERNS = [
    /^(.+?):\s*([\d.]+)\s*([a-zA-Z/%]+)?\s*(?:\((.+?)\))?$/,
    /^(.+?)\s+([\d.]+)\s*([a-zA-Z/%]+)\s*(?:ref[:\s]*(.+))?$/i,
  ];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    for (const pattern of LAB_PATTERNS) {
      const match = trimmed.match(pattern);
      if (match) {
        results.push({
          parameter: match[1].trim(),
          value: match[2],
          unit: match[3] || null,
          reference_range: match[4] || null,
          is_abnormal: null,
        });
        break;
      }
    }
  }

  return results;
}
