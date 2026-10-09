/**
 * OCR fallback for scanned/image-only PDF pages (ROADMAP item 14).
 *
 * Deliberately a single, thin, isolated wrapper around tesseract.js — kept
 * as small as possible because it's the one piece of this feature that
 * could not be verified end-to-end in the environment this was built in:
 * the native `canvas` npm package (needed to give jsdom's
 * `canvas.getContext("2d")` a real implementation) failed to build there —
 * missing system pangocairo/Cairo headers, confirmed directly, not
 * guessed — so no automated test exercises this function's real
 * recognition call. It still works in a real browser (which has a native
 * Canvas implementation); only this one function's test coverage is the gap.
 * `pageNeedsOcr()` (pdf_extraction.ts), the logic that decides whether this
 * function runs at all, is fully unit-tested regardless.
 */
import Tesseract from "tesseract.js";

export async function ocrPage(canvas: HTMLCanvasElement): Promise<string> {
  const { data } = await Tesseract.recognize(canvas, "eng");
  return data.text.trim();
}
