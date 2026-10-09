/**
 * Real PDF text extraction (ROADMAP item 14) — replaces the old
 * `FileReader.readAsText()` stub, which produced garbage for every real PDF
 * (it read binary PDF bytes as if they were plain text).
 *
 * Uses pdfjs-dist's LEGACY build (`pdfjs-dist/legacy/build/pdf.mjs`), not the
 * main build — verified directly that this project's test environment
 * (vitest.config.ts: environment "jsdom") lacks `DOMMatrix`/`Path2D`/
 * `ImageData`, which the main build needs even for text-only extraction. The
 * legacy build is pdfjs-dist's own documented entry point for environments
 * like this one, and is used here for both app code and tests — one code
 * path, not a browser/test split.
 *
 * Worker: runs on the main thread, not a real Worker — deliberately, after
 * hitting a real, verified failure with the alternative. A first attempt
 * wired `GlobalWorkerOptions.workerSrc` via Vite's `new URL(..., import.meta.url)`
 * pattern (the standard approach for a real worker thread), but this
 * project's test environment (jsdom) defines a non-functional global
 * `Worker`, which makes pdfjs-dist detect a browser-like environment and
 * attempt to actually use it — unlike plain Node (no `Worker` global at
 * all), which cleanly auto-falls-back. That attempt, and its own internal
 * fallback ("fake worker"), both failed under jsdom/Vite's dev-server URL
 * rewriting (`Setting up fake worker failed: ... protocol 'http:'`).
 * The fix below is pdfjs-dist's own documented pattern for exactly this
 * case: statically import the worker module (a normal, Vite-bundleable
 * import, not a runtime URL fetch) and register it on `globalThis.pdfjsWorker`.
 * `PDFWorker`'s internal fake-worker setup checks that global FIRST, before
 * ever attempting a real `Worker` or a dynamic `import()` of a URL — so this
 * one line avoids both failure paths, in one code path for app and tests
 * alike. Trade-off: PDF parsing runs on the main thread instead of a real
 * background worker — acceptable for the handful of pages a clinical
 * document upload typically has, and this repo had no existing worker-asset
 * precedent to begin with.
 */
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsWorker from "pdfjs-dist/legacy/build/pdf.worker.mjs";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";

(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

/** Below this length (after trimming), a page's extracted text is treated as absent — see pageNeedsOcr. */
const MIN_TEXT_LENGTH = 3;

/**
 * Reads a File as an ArrayBuffer via FileReader rather than
 * `File.prototype.arrayBuffer()` — the latter isn't implemented under this
 * project's jsdom test environment (confirmed directly), while FileReader is
 * universally supported in both real browsers and jsdom.
 */
function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

export async function loadPdfDocument(file: File): Promise<PDFDocumentProxy> {
  const arrayBuffer = await readFileAsArrayBuffer(file);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  return loadingTask.promise;
}

/**
 * extractLabResults() (file_adapter/index.ts) matches lab readings
 * line-by-line ("parameter: value unit (range)"), so line breaks must
 * survive extraction — pdfjs-dist's text items carry no literal "\n",
 * only a per-item `hasEOL` flag marking where a visual line ends.
 */
export async function extractPageText(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const content = await page.getTextContent();
  let text = "";
  for (const item of content.items) {
    if (!("str" in item)) continue;
    text += item.str;
    text += item.hasEOL ? "\n" : " ";
  }
  return text.trim();
}

/**
 * Convenience wrapper for the no-OCR case (and for testing): extracts every
 * page's text, in order. Does not attempt OCR for text-less pages — callers
 * that need the OCR fallback should use `loadPdfDocument`/`extractPageText`/
 * `renderPageToCanvas` directly (see file_adapter/index.ts).
 */
export async function extractPdfPages(file: File): Promise<string[]> {
  const pdf = await loadPdfDocument(file);
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    pages.push(await extractPageText(pdf, i));
  }
  return pages;
}

/**
 * True when a page has no real text layer — the heuristic for "this page is
 * a scanned image, not typed text" that routes a page to OCR. Pure and
 * dependency-free so it's cheaply unit-testable on its own, independent of
 * whether pdfjs-dist itself can run in a given environment.
 */
export function pageNeedsOcr(pageText: string): boolean {
  return pageText.trim().length < MIN_TEXT_LENGTH;
}

/** Renders a PDF page onto an existing canvas, for OCR to run against. Browser-only (needs a real 2D canvas context). */
export async function renderPageToCanvas(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
): Promise<void> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 2 });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  if (!canvas.getContext("2d")) throw new Error("Canvas 2D context unavailable — cannot render PDF page for OCR");
  await page.render({ canvas, viewport }).promise;
}
